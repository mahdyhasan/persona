import express from 'express';
import { z } from 'zod';
import OpenAI from 'openai';
import pool from '../db';
import { RunAnalysisSchema } from '../validators';
import dotenv from 'dotenv';
dotenv.config();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const router = express.Router();

// POST /api/analyses - Run mock analysis
router.post('/', async (req, res) => {
  try {
    const validatedData = RunAnalysisSchema.parse(req.body);
    const DEFAULT_USER_ID = parseInt(process.env.DEFAULT_USER_ID || '1', 10);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // STEP 1: Save raw profile
      const rawText = validatedData.raw_text;
      const [rawProfileResult] = await connection.query<any>(
        `INSERT INTO raw_profiles (
          submitted_by, source, raw_text, source_url, char_count,
          extracted_name, extracted_role, extracted_company, extracted_location, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          1,
          validatedData.source,
          rawText,
          validatedData.source_url || null,
          rawText.length,
          null,
          null,
          null,
          null
        ]
      );
      const rawProfileId = rawProfileResult.insertId;

      // STEP 2: Load all active personas
      const [personasRows] = await connection.query<any[]>(
        'SELECT id, full_name, fit_score, archetype_id, avatar_initials, accent_color FROM personas WHERE status != ?',
        ['archived']
      );
      const personas = personasRows as any[];
      const personasCount = personas.length;

      // STEP 3: Run OpenAI analysis
      const startTime = Date.now();
      
      // Prepare personas context for AI
      const personasContext = personas.map(p => ({
        id: p.id,
        name: p.full_name,
        fit_score: p.fit_score
      })).join('\n');

      const systemPrompt = `You are a partnership intelligence analyst. Your task is to analyze LinkedIn profiles and determine how well they match against a database of partner personas.

You will be given:
1. A LinkedIn profile text to analyze
2. A list of reference personas with their fit scores

Your analysis should:
1. Extract key information (name, role, company, location if available)
2. Calculate an overall partnership fit score (0-100)
3. Score against each persona (0-100) with reasoning
4. Identify 3-5 strengths (positive indicators)
5. Identify 2-3 red flags (concerns)
6. Suggest a 5-step outreach approach
7. Generate a compelling outreach hook
8. Create a brief analysis summary

Scoring criteria:
- Independent operators (consultants, freelancers, advisors) score higher
- Technical/IT background is valuable
- Community leadership or social impact work is positive
- Large professional networks are assets
- Employer constraints are concerns
- Limited experience or thin profiles reduce scores

Respond in strict JSON format with this structure:
{
  "extracted_info": {
    "name": "string or null",
    "role": "string or null",
    "company": "string or null",
    "location": "string or null"
  },
  "overall_score": 0-100,
  "archetype_label": "string (e.g., 'The IT Freelancer-Consultant')",
  "persona_scores": [
    {
      "persona_id": "id from list",
      "score": 0-100,
      "reason": "brief explanation"
    }
  ],
  "strengths": ["strength 1", "strength 2", ...],
  "red_flags": ["flag 1", "flag 2", ...],
  "approach_steps": [
    {"step": 1, "action": "action name", "detail": "detailed description"},
    ...
  ],
  "short_analysis": "2-3 sentence summary",
  "outreach_hook": "one compelling opening line"
}`;

      const userPrompt = `LinkedIn Profile to analyze:
${rawText}

Reference Personas (ID - Name - Fit Score):
${personasContext}`;

      let aiAnalysis;
      try {
        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.7,
          response_format: { type: 'json_object' }
        });

        aiAnalysis = JSON.parse(completion.choices[0].message.content || '{}');
      } catch (aiError: any) {
        console.error('OpenAI API error:', aiError.message || aiError);
        return res.status(500).json({ 
          success: false, 
          error: `Failed to analyze profile with AI: ${aiError.message || 'Unknown error'}` 
        });
      }

      const processingMs = Date.now() - startTime;

      // Calculate ranks for persona scores
      aiAnalysis.persona_scores.sort((a: any, b: any) => b.score - a.score);
      aiAnalysis.persona_scores.forEach((ps: any, index: number) => {
        ps.rank = index + 1;
      });

      // Match persona scores with full persona data
      const personaScores = aiAnalysis.persona_scores.map((ps: any) => {
        const persona = personas.find(p => p.id === ps.persona_id);
        return {
          id: ps.persona_id,
          full_name: persona?.full_name || 'Unknown',
          avatar_initials: persona?.avatar_initials || '??',
          accent_color: persona?.accent_color || '#6b7280',
          score: ps.score,
          reason: ps.reason,
          rank: ps.rank
        };
      });

      const closestPersona = personaScores.length > 0 ? personaScores[0] : null;
      const archetypeLabel = aiAnalysis.archetype_label || 'Unknown';
      const overallScore = aiAnalysis.overall_score || 0;
      const shortAnalysis = aiAnalysis.short_analysis || '';
      const outreachHook = aiAnalysis.outreach_hook || '';
      const strengths = aiAnalysis.strengths || [];
      const redFlags = aiAnalysis.red_flags || [];
      const approachSteps = aiAnalysis.approach_steps || [];

      // Update raw profile with extracted info
      await connection.query(
        `UPDATE raw_profiles 
         SET extracted_name = ?, extracted_role = ?, extracted_company = ?, extracted_location = ?
         WHERE id = ?`,
        [
          aiAnalysis.extracted_info?.name || null,
          aiAnalysis.extracted_info?.role || null,
          aiAnalysis.extracted_info?.company || null,
          aiAnalysis.extracted_info?.location || null,
          rawProfileId
        ]
      );

      // STEP 7: Insert analysis results
      
      // Validate that closest_persona_id exists in personas table
      let validClosestPersonaId = null;
      if (closestPersona?.id) {
        const [personaCheck] = await connection.query<any[]>(
          'SELECT id FROM personas WHERE id = ?',
          [closestPersona.id]
        );
        if (personaCheck.length > 0) {
          validClosestPersonaId = closestPersona.id;
        }
      }
      
      // Get archetype_id from archetype_label
      let validArchetypeId = null;
      if (archetypeLabel) {
        const [archetypeCheck] = await connection.query<any[]>(
          'SELECT id FROM archetypes WHERE label = ?',
          [archetypeLabel]
        );
        if (archetypeCheck.length > 0) {
          validArchetypeId = archetypeCheck[0].id;
        }
      }
      const [analysisResult] = await connection.query<any>(
        `INSERT INTO analyses (
          raw_profile_id, run_by, ai_model, personas_count, processing_ms,
          overall_score, archetype_id, archetype_label, closest_persona_id, short_analysis,
          outreach_hook, is_saved, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NOW())`, // <--- Added '0' here
        [
          rawProfileId,
          1,
          'gpt-4o-mini',
          personasCount,
          processingMs,
          overallScore,
          validArchetypeId || 1, 
          archetypeLabel,
          validClosestPersonaId,
          shortAnalysis,
          outreachHook
        ]
      );
      const analysisId = analysisResult.insertId;

      // Insert persona scores
      for (const ps of personaScores) {
        await connection.query(
          `INSERT INTO analysis_persona_scores (analysis_id, persona_id, score, reason, rank_position)
           VALUES (?, ?, ?, ?, ?)`,
          [analysisId, ps.id, ps.score, ps.reason, ps.rank]
        );
      }

      // Insert strengths
      for (const strength of strengths) {
        await connection.query(
          'INSERT INTO analysis_strengths (analysis_id, strength, sort_order) VALUES (?, ?, ?)',
          [analysisId, strength, strengths.indexOf(strength)]
        );
      }

      // Insert red flags
      for (const flag of redFlags) {
        await connection.query(
          'INSERT INTO analysis_red_flags (analysis_id, red_flag, sort_order) VALUES (?, ?, ?)',
          [analysisId, flag, redFlags.indexOf(flag)]
        );
      }

      // Insert approach steps
      for (const step of approachSteps) {
        await connection.query(
          'INSERT INTO analysis_approach_steps (analysis_id, step_number, action, detail) VALUES (?, ?, ?, ?)',
          [analysisId, step.step, step.action, step.detail]
        );
      }

      // Insert generated brief
      await connection.query(
        `INSERT INTO generated_briefs (analysis_id, summary, outreach_strategy, outreach_hook, is_saved_as_persona, created_at)
         VALUES (?, ?, ?, ?, 0, NOW())`,
        [analysisId, shortAnalysis, approachSteps.map(s => s.detail).join('\n'), outreachHook]
      );

      await connection.commit();

      // Prepare response
      const response = {
        analysisId,
        overallScore,
        archetypeLabel: archetypeLabel || 'Unknown',
        shortAnalysis,
        outreachHook,
        closestMatch: closestPersona ? {
          id: closestPersona.id,
          full_name: closestPersona.full_name,
          avatar_initials: closestPersona.avatar_initials,
          accent_color: closestPersona.accent_color
        } : null,
        similarityScores: personaScores.map(ps => ({
          personaId: ps.id,
          name: ps.full_name,
          avatar_initials: ps.avatar_initials,
          accent_color: ps.accent_color,
          score: ps.score,
          reason: ps.reason,
          rank: ps.rank
        })),
        strengths,
        redFlags,
        approachSteps: approachSteps.map(s => ({
          step: s.step,
          action: s.action,
          detail: s.detail
        }))
      };

      res.status(201).json({ success: true, data: response });
    } catch (error: any) {
      console.error('Transaction error:', error.message);
      console.error('Error details:', error);
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
      });
    }
    console.error('Error running analysis:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ success: false, error: `Database error: ${error.message}` });
  }
});

// GET /api/analyses - List analyses
router.get('/', async (req, res) => {
  try {
    const [analyses] = await pool.query<any[]>(`
      SELECT an.id, an.overall_score, an.archetype_label, an.short_analysis,
             an.is_saved, an.created_at,
             rp.extracted_name, rp.extracted_role, rp.source,
             p.full_name as closest_persona_name, p.accent_color
      FROM analyses an
      JOIN raw_profiles rp ON rp.id = an.raw_profile_id
      LEFT JOIN personas p ON p.id = an.closest_persona_id
      ORDER BY an.created_at DESC
      LIMIT 50
    `);

    res.json({ success: true, data: analyses });
  } catch (error) {
    console.error('Error fetching analyses:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// GET /api/analyses/:id - Get full analysis detail
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Get main analysis data
    const [analyses] = await pool.query<any[]>(`
      SELECT an.*, rp.raw_text, rp.extracted_name, rp.extracted_role, rp.extracted_company,
             rp.extracted_location, rp.source, rp.source_url
      FROM analyses an
      JOIN raw_profiles rp ON rp.id = an.raw_profile_id
      WHERE an.id = ?
    `, [id]);

    if (!analyses.length) {
      return res.status(404).json({ success: false, error: 'Analysis not found' });
    }

    const analysis = analyses[0];

    // Get persona scores with persona details
    const [personaScores] = await pool.query<any[]>(`
      SELECT aps.*, p.full_name, p.avatar_initials, p.accent_color
      FROM analysis_persona_scores aps
      JOIN personas p ON p.id = aps.persona_id
      WHERE aps.analysis_id = ?
      ORDER BY aps.score DESC
    `, [id]);

    // Get strengths
    const [strengths] = await pool.query<any[]>(
      'SELECT strength FROM analysis_strengths WHERE analysis_id = ? ORDER BY sort_order',
      [id]
    );

    // Get red flags
    const [redFlags] = await pool.query<any[]>(
      'SELECT red_flag FROM analysis_red_flags WHERE analysis_id = ? ORDER BY sort_order',
      [id]
    );

    // Get approach steps
    const [approachSteps] = await pool.query<any[]>(
      'SELECT step_number, action, detail FROM analysis_approach_steps WHERE analysis_id = ? ORDER BY step_number',
      [id]
    );

    // Get generated brief
    const [briefs] = await pool.query<any[]>(
      'SELECT * FROM generated_briefs WHERE analysis_id = ?',
      [id]
    );

    const analysisDetail = {
      ...analysis,
      similarityScores: personaScores.map((ps: any) => ({
        personaId: ps.persona_id,
        name: ps.full_name,
        avatar_initials: ps.avatar_initials,
        accent_color: ps.accent_color,
        score: ps.score,
        reason: ps.reason,
        rank: ps.rank_position
      })),
      strengths: strengths.map((s: any) => s.strength),
      redFlags: redFlags.map((rf: any) => rf.red_flag),
      approachSteps: approachSteps.map((as: any) => ({
        step: as.step_number,
        action: as.action,
        detail: as.detail
      })),
      generatedBrief: briefs[0] || null
    };

    res.json({ success: true, data: analysisDetail });
  } catch (error) {
    console.error('Error fetching analysis:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// PATCH /api/analyses/:id/save - Mark analysis as saved
router.patch('/:id/save', async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      'UPDATE analyses SET is_saved = 1 WHERE id = ?',
      [id]
    );

    res.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('Error saving analysis:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

export default router;