import express from 'express';
import { z } from 'zod';
import pool from '../db';
import { CreatePersonaSchema, UpdatePersonaStatusSchema } from '../validators';

const router = express.Router();

// GET /api/personas - List all personas (non-archived)
router.get('/', async (req, res) => {
  try {
    const [personasRows] = await pool.query<any[]>(`
      SELECT p.*, a.label as archetype_label, pb.summary, pb.outreach_hook
      FROM personas p
      LEFT JOIN archetypes a ON a.id = p.archetype_id
      LEFT JOIN persona_briefs pb ON pb.persona_id = p.id
      WHERE p.status != 'archived'
      ORDER BY p.fit_score DESC
    `);

    // Fetch tags and skills for each persona
    const personas = await Promise.all(personasRows.map(async (persona: any) => {
      const [tagsRows] = await pool.query<any[]>(   
        'SELECT tag FROM persona_tags WHERE persona_id = ? ORDER BY sort_order',
        [persona.id]
      );
      const [skillsRows] = await pool.query<any[]>(
        'SELECT skill FROM persona_skills WHERE persona_id = ? ORDER BY sort_order',
        [persona.id]
      );

      return {
        ...persona,
        tags: tagsRows.map((t: any) => t.tag),
        skills: skillsRows.map((s: any) => s.skill),
      };
    }));

    res.json({ success: true, data: personas });
  } catch (error) {
    console.error('Error fetching personas:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// GET /api/personas/:id - Get full persona detail
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Get main persona data
    const [personas] = await pool.query<any[]>(`
      SELECT p.*, a.label as archetype_label, pb.summary, pb.outreach_hook,
             pb.outreach_strategy, pb.behavioral_signals
      FROM personas p
      LEFT JOIN archetypes a ON a.id = p.archetype_id
      LEFT JOIN persona_briefs pb ON pb.persona_id = p.id
      WHERE p.id = ?
    `, [id]);

    if (!personas.length) {
      return res.status(404).json({ success: false, error: 'Persona not found' });
    }

    const persona = personas[0];

    // Get child table data
    const [tags] = await pool.query<any[]>(
      'SELECT tag FROM persona_tags WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );
    const [skills] = await pool.query<any[]>(
      'SELECT skill FROM persona_skills WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );
    const [motivations] = await pool.query<any[]>(
      'SELECT motivation FROM persona_motivations WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );
    const [gaps] = await pool.query<any[]>(
      'SELECT gap FROM persona_gaps WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );
    const [values] = await pool.query<any[]>(
      'SELECT value_prop FROM persona_values WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );
    const [experience] = await pool.query<any[]>(
      'SELECT * FROM persona_experience WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );
    const [education] = await pool.query<any[]>(
      'SELECT * FROM persona_education WHERE persona_id = ? ORDER BY sort_order',
      [id]
    );

    const personaDetail = {
      ...persona,
      tags: tags.map((t: any) => t.tag),
      skills: skills.map((s: any) => s.skill),
      motivations: motivations.map((m: any) => m.motivation),
      gaps: gaps.map((g: any) => g.gap),
      values: values.map((v: any) => v.value_prop),
      experience,
      education,
    };

    res.json({ success: true, data: personaDetail });
  } catch (error) {
    console.error('Error fetching persona:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// POST /api/personas - Create new persona
router.post('/', async (req, res) => {
  try {
    // Validate input
    const validatedData = CreatePersonaSchema.parse(req.body);
    const DEFAULT_USER_ID = parseInt(process.env.DEFAULT_USER_ID || '1', 10);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Insert persona
      const [result] = await connection.query<any>(
        `INSERT INTO personas (
          created_by, full_name, role, company, location_city, location_country, location_region,
          avatar_initials, accent_color, linkedin_url, linkedin_followers, linkedin_connections,
          fit_score, archetype_id, years_experience, status, partner_status, notes, is_seed, added_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
        [
          1,
          validatedData.full_name,
          validatedData.role || null,
          validatedData.company || null,
          validatedData.location_city || null,
          validatedData.location_country || null,
          validatedData.location_region || null,
          validatedData.avatar_initials,
          validatedData.accent_color,
          validatedData.linkedin_url || null,
          validatedData.linkedin_followers || null,
          validatedData.linkedin_connections || null,
          validatedData.fit_score,
          validatedData.archetype_id || null,
          validatedData.years_experience || null,
          validatedData.status,
          'prospect',
          validatedData.notes || null,
          0
        ]
      );

      const newPersonaId = result.insertId;

      // Insert tags
      if (validatedData.tags && validatedData.tags.length > 0) {
        for (const tag of validatedData.tags) {
          await connection.query(
            'INSERT INTO persona_tags (persona_id, tag, sort_order) VALUES (?, ?, ?)',
            [newPersonaId, tag, validatedData.tags.indexOf(tag)]
          );
        }
      }

      // Insert skills
      if (validatedData.skills && validatedData.skills.length > 0) {
        for (const skill of validatedData.skills) {
          await connection.query(
            'INSERT INTO persona_skills (persona_id, skill, sort_order) VALUES (?, ?, ?)',
            [newPersonaId, skill, validatedData.skills.indexOf(skill)]
          );
        }
      }

      // Insert motivations
      if (validatedData.motivations && validatedData.motivations.length > 0) {
        for (const motivation of validatedData.motivations) {
          await connection.query(
            'INSERT INTO persona_motivations (persona_id, motivation, sort_order) VALUES (?, ?, ?)',
            [newPersonaId, motivation, validatedData.motivations.indexOf(motivation)]
          );
        }
      }

      // Insert gaps
      if (validatedData.gaps && validatedData.gaps.length > 0) {
        for (const gap of validatedData.gaps) {
          await connection.query(
            'INSERT INTO persona_gaps (persona_id, gap, sort_order) VALUES (?, ?, ?)',
            [newPersonaId, gap, validatedData.gaps.indexOf(gap)]
          );
        }
      }

      // Insert values
      if (validatedData.values && validatedData.values.length > 0) {
        for (const value of validatedData.values) {
          await connection.query(
            'INSERT INTO persona_values (persona_id, value_prop, sort_order) VALUES (?, ?, ?)',
            [newPersonaId, value, validatedData.values.indexOf(value)]
          );
        }
      }

      // Insert brief
      if (validatedData.brief_summary) {
        await connection.query(
          `INSERT INTO persona_briefs (persona_id, summary, outreach_strategy, generated_by_ai)
           VALUES (?, ?, ?, 0)`,
          [newPersonaId, validatedData.brief_summary, validatedData.brief_outreach || null]
        );
      }

      await connection.commit();

      res.status(201).json({ success: true, data: { id: newPersonaId } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
      });
    }
    console.error('Error creating persona:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// PATCH /api/personas/:id - Update persona status
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = UpdatePersonaStatusSchema.parse(req.body);

    const updates: string[] = [];
    const values: any[] = [];

    if (validatedData.status !== undefined) {
      updates.push('status = ?');
      values.push(validatedData.status);
    }
    if (validatedData.partner_status !== undefined) {
      updates.push('partner_status = ?');
      values.push(validatedData.partner_status);
    }
    if (validatedData.notes !== undefined) {
      updates.push('notes = ?');
      values.push(validatedData.notes);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    updates.push('updated_at = NOW()');
    values.push(id);

    await pool.query(
      `UPDATE personas SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    res.json({ success: true, data: { updated: true } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(422).json({
        success: false,
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
      });
    }
    console.error('Error updating persona:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

// DELETE /api/personas/:id - Soft delete (archive)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      'UPDATE personas SET status = ?, updated_at = NOW() WHERE id = ?',
      ['archived', id]
    );

    res.json({ success: true, data: { archived: true } });
  } catch (error) {
    console.error('Error deleting persona:', error);
    res.status(500).json({ success: false, error: 'Database error' });
  }
});

export default router;