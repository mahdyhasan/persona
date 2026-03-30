-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Feb 18, 2026 at 08:04 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.16

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `partner_intel`
--

-- --------------------------------------------------------

--
-- Table structure for table `activity_log`
--

CREATE TABLE `activity_log` (
  `id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `action` enum('persona_created','persona_updated','persona_archived','analysis_run','analysis_saved','brief_generated','brief_saved_as_persona','outreach_logged','partner_status_changed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. persona, analysis, outreach_contact',
  `entity_id` int DEFAULT NULL,
  `old_value` json DEFAULT NULL COMMENT 'Previous state snapshot (for updates)',
  `new_value` json DEFAULT NULL COMMENT 'New state snapshot',
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Full audit trail of all significant user actions. Immutable append-only log.';

-- --------------------------------------------------------

--
-- Table structure for table `analyses`
--

CREATE TABLE `analyses` (
  `id` int NOT NULL,
  `raw_profile_id` int DEFAULT NULL,
  `run_by` int DEFAULT NULL,
  `ai_model` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'claude-sonnet-4-5-20250929',
  `personas_count` tinyint NOT NULL DEFAULT '0' COMMENT 'Number of personas in DB at time of analysis',
  `processing_ms` int DEFAULT NULL COMMENT 'Total processing time in milliseconds',
  `overall_score` tinyint NOT NULL DEFAULT '0',
  `archetype_id` int DEFAULT NULL,
  `archetype_label` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Cached label in case archetype is later renamed',
  `closest_persona_id` int DEFAULT NULL,
  `short_analysis` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT '2–3 sentence plain-language match summary',
  `outreach_hook` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Strongest single outreach opener for this profile',
  `is_saved` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = user has saved this analysis',
  `promoted_persona_id` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `analysis_approach_steps`
--

CREATE TABLE `analysis_approach_steps` (
  `id` int NOT NULL,
  `analysis_id` int DEFAULT NULL,
  `step_number` tinyint NOT NULL,
  `action` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Short action label e.g. Find mutual connection',
  `detail` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Full description of the step',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Step-by-step outreach approach plan per analysis. Typically 4–6 steps.';

-- --------------------------------------------------------

--
-- Table structure for table `analysis_persona_scores`
--

CREATE TABLE `analysis_persona_scores` (
  `id` int NOT NULL,
  `analysis_id` int NOT NULL,
  `persona_id` int NOT NULL,
  `score` tinyint NOT NULL COMMENT '0–100 similarity to this persona',
  `reason` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'One-line explanation of the score',
  `rank_position` tinyint DEFAULT NULL COMMENT '1 = closest match, 2 = second, etc.',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `analysis_red_flags`
--

CREATE TABLE `analysis_red_flags` (
  `id` int NOT NULL,
  `analysis_id` int DEFAULT NULL,
  `red_flag` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Risks and concerns identified in the analyzed profile. Shown in results red flags card.';

-- --------------------------------------------------------

--
-- Table structure for table `analysis_strengths`
--

CREATE TABLE `analysis_strengths` (
  `id` int NOT NULL,
  `analysis_id` int DEFAULT NULL,
  `strength` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Positive partnership signals identified in the analyzed profile.';

-- --------------------------------------------------------

--
-- Table structure for table `archetypes`
--

CREATE TABLE `archetypes` (
  `id` int NOT NULL,
  `slug` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'URL-safe lowercase e.g. it-freelancer-consultant',
  `label` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Display label e.g. The IT Freelancer-Consultant',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `is_system` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = built-in, 0 = user-defined',
  `created_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Normalised partner archetypes. Reference table for personas and analysis results.';

--
-- Dumping data for table `archetypes`
--

INSERT INTO `archetypes` (`id`, `slug`, `label`, `description`, `is_system`, `created_by`, `created_at`) VALUES
(1, 'it-freelancer-consultant', 'The IT Freelancer-Consultant', 'Solo IT professional in the Microsoft/cloud stack. Has clients, needs delivery partners.', 1, NULL, '2026-02-17 12:42:11'),
(2, 'fractional-executive', 'The Fractional Executive', 'Fractional CPO/CFO/CTO serving startups. Encounters pain they cannot solve alone.', 1, NULL, '2026-02-17 12:42:11'),
(3, 'global-connector', 'The Global Connector', 'Sales or advisory professional with access to CTOs and engineering leaders across geographies.', 1, NULL, '2026-02-17 12:42:11'),
(4, 'technical-champion', 'The Technical Champion', 'Embedded senior technical professional. Validates partnerships internally.', 1, NULL, '2026-02-17 12:42:11'),
(5, 'diaspora-community-leader', 'The Diaspora Community Leader', 'Entrepreneur with deep trust networks in a diaspora or immigrant business community.', 1, NULL, '2026-02-17 12:42:11'),
(6, 'startup-serving-consultant', 'The Startup-Serving Consultant', 'Solo advisor actively serving early-stage startups and SMBs. Commission income is attractive.', 1, NULL, '2026-02-17 12:42:11'),
(7, 'compliance-specialist', 'The Compliance & Security Specialist', 'EU/US compliance or cybersecurity consultant navigating NIS2 or SOC2.', 1, NULL, '2026-02-17 12:42:11'),
(8, 'fractional-ops-consultant', 'The Fractional Ops Consultant', 'Independent operator with multi-geography client base and founder-level trust.', 1, NULL, '2026-02-17 12:42:11');

-- --------------------------------------------------------

--
-- Table structure for table `generated_briefs`
--

CREATE TABLE `generated_briefs` (
  `id` int NOT NULL,
  `analysis_id` int DEFAULT NULL,
  `summary` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `outreach_strategy` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `outreach_hook` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ai_model` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_saved_as_persona` tinyint(1) NOT NULL DEFAULT '0',
  `saved_persona_id` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI-generated persona brief from an analysis. Can be promoted to a seed persona.';

-- --------------------------------------------------------

--
-- Table structure for table `generated_brief_gaps`
--

CREATE TABLE `generated_brief_gaps` (
  `id` int NOT NULL,
  `brief_id` int DEFAULT NULL,
  `gap` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gaps/risks extracted from AI-generated brief.';

-- --------------------------------------------------------

--
-- Table structure for table `generated_brief_motivations`
--

CREATE TABLE `generated_brief_motivations` (
  `id` int NOT NULL,
  `brief_id` int DEFAULT NULL,
  `motivation` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Motivations extracted from AI-generated brief.';

-- --------------------------------------------------------

--
-- Table structure for table `generated_brief_skills`
--

CREATE TABLE `generated_brief_skills` (
  `id` int NOT NULL,
  `brief_id` int DEFAULT NULL,
  `skill` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Skills extracted from AI-generated brief.';

-- --------------------------------------------------------

--
-- Table structure for table `generated_brief_values`
--

CREATE TABLE `generated_brief_values` (
  `id` int NOT NULL,
  `brief_id` int DEFAULT NULL,
  `value_prop` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Value propositions extracted from AI-generated brief.';

-- --------------------------------------------------------

--
-- Table structure for table `mutual_connections`
--

CREATE TABLE `mutual_connections` (
  `id` int NOT NULL,
  `contact_id` int DEFAULT NULL,
  `connector_name` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'The person who can make the intro',
  `connector_linkedin` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `connector_role` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `relationship_note` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'How you know this connector',
  `intro_requested` tinyint(1) NOT NULL DEFAULT '0',
  `intro_request_date` date DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Known bridge people who can provide warm introductions to outreach contacts.';

--
-- Dumping data for table `mutual_connections`
--

INSERT INTO `mutual_connections` (`id`, `contact_id`, `connector_name`, `connector_linkedin`, `connector_role`, `relationship_note`, `intro_requested`, `intro_request_date`, `created_by`, `created_at`) VALUES
(1, 1, 'Mr. Ratul', NULL, 'Mutual LinkedIn Connection', 'Appears as a shared connection on Sabah\'s LinkedIn profile. Listed as a bridge to Sabah.', 0, NULL, 0, '2026-02-17 14:32:17'),
(2, 2, 'Aamir Qutub', NULL, 'Mutual LinkedIn Connection', 'One of 73 mutual connections with Anna. Shared across multiple profiles in this network.', 0, NULL, 0, '2026-02-17 14:32:17'),
(3, 2, 'Md Zahurul Islam (PMP, CSM)', NULL, 'Mutual LinkedIn Connection', 'Named mutual connection on Anna\'s LinkedIn profile.', 0, NULL, 0, '2026-02-17 14:32:17'),
(4, 3, 'Aamir Qutub', NULL, 'Mutual LinkedIn Connection', 'Named mutual connection on Evan\'s LinkedIn. 3 total mutual connections listed.', 0, NULL, 0, '2026-02-17 14:32:17'),
(5, 3, 'Md Sakib Al Mahmud', NULL, 'Mutual LinkedIn Connection', 'Named mutual connection on Evan\'s LinkedIn profile.', 0, NULL, 0, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `outreach_activities`
--

CREATE TABLE `outreach_activities` (
  `id` int NOT NULL,
  `contact_id` int DEFAULT NULL,
  `performed_by` int DEFAULT NULL,
  `channel` enum('linkedin_dm','email','phone','mutual_intro','event','other') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `outcome` enum('sent','opened','replied','meeting_booked','declined','no_response','bounced') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'sent',
  `activity_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `subject` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Email subject or LinkedIn message preview',
  `body` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Full message text (optional)',
  `notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `follow_up_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Full log of every touchpoint with a contact. Email, LinkedIn DM, calls, intros etc.';

-- --------------------------------------------------------

--
-- Table structure for table `outreach_contacts`
--

CREATE TABLE `outreach_contacts` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `analysis_id` int DEFAULT NULL,
  `full_name` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `company` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `linkedin_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `partner_status` enum('prospect','contacted','in_discussion','active','paused','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'prospect',
  `fit_score` tinyint DEFAULT NULL,
  `assigned_to` int DEFAULT NULL,
  `notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `next_action` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_action_date` date DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='People identified for outreach. Tracks every contact through the partnership pipeline.';

--
-- Dumping data for table `outreach_contacts`
--

INSERT INTO `outreach_contacts` (`id`, `persona_id`, `analysis_id`, `full_name`, `role`, `company`, `linkedin_url`, `email`, `location`, `partner_status`, `fit_score`, `assigned_to`, `notes`, `next_action`, `next_action_date`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 1, NULL, 'Sabah Kettab', 'Principal CEO', 'IT Eco Systems Solutions Ltd.', 'https://linkedin.com/in/sabah-kettab', NULL, NULL, 'prospect', 92, NULL, NULL, NULL, NULL, 1, '2026-02-17 14:32:17', '2026-02-17 20:32:17'),
(2, 2, NULL, 'Anna Piasek', 'Tech People Partner & HR Consultant', 'Savvy Venus / Invia CEE', 'https://linkedin.com/in/anna-piasek', NULL, NULL, 'prospect', 88, NULL, NULL, NULL, NULL, 1, '2026-02-17 14:32:17', '2026-02-17 20:32:17'),
(3, 3, NULL, 'Evan Altizer', 'Software Outsourcing Advisor', 'Accelerance', 'https://linkedin.com/in/evan-altizer', NULL, NULL, 'contacted', 79, NULL, NULL, NULL, NULL, 1, '2026-02-17 14:32:17', '2026-02-17 20:32:17'),
(4, 4, NULL, 'Herman Kulild Dragesund', 'Senior Project Manager', 'Gture', 'https://linkedin.com/in/herman-kulild-dragesund', NULL, NULL, 'prospect', 71, NULL, NULL, NULL, NULL, 1, '2026-02-17 14:32:17', '2026-02-17 20:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `personas`
--

CREATE TABLE `personas` (
  `id` int NOT NULL,
  `created_by` int DEFAULT NULL,
  `full_name` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Current job title',
  `company` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location_city` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location_country` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location_region` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. Eastern Europe, Nordic',
  `avatar_initials` char(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '2-letter initials for avatar display',
  `accent_color` char(7) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Hex color e.g. #c4622d. Unique per persona.',
  `linkedin_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `linkedin_followers` int DEFAULT NULL,
  `linkedin_connections` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. 500+ or exact integer as string',
  `website_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `fit_score` tinyint NOT NULL DEFAULT '0' COMMENT '0–100 overall partner fit score',
  `archetype_id` int DEFAULT NULL,
  `years_experience` decimal(4,1) DEFAULT NULL COMMENT 'Total years of relevant experience',
  `status` enum('active','warm','cold','archived') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `partner_status` enum('prospect','contacted','in_discussion','active','paused','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'prospect',
  `is_seed` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 = manually added seed. 0 = promoted from analysis.',
  `source_analysis_id` int DEFAULT NULL,
  `notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Internal freeform notes',
  `added_date` date NOT NULL DEFAULT (curdate()),
  `last_reviewed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `personas`
--

INSERT INTO `personas` (`id`, `created_by`, `full_name`, `role`, `company`, `location_city`, `location_country`, `location_region`, `avatar_initials`, `accent_color`, `linkedin_url`, `linkedin_followers`, `linkedin_connections`, `website_url`, `fit_score`, `archetype_id`, `years_experience`, `status`, `partner_status`, `is_seed`, `source_analysis_id`, `notes`, `added_date`, `last_reviewed_at`, `created_at`, `updated_at`) VALUES
(1, 1, 'Sabah Kettab', 'IT Entrepreneur & Microsoft Partner', 'IT Eco Systems Solutions Ltd.', 'Sofia', 'Bulgaria', 'Eastern Europe', 'SK', '#c4622d', 'https://www.linkedin.com/in/sabah-kettab-780b258b/?originalSubdomain=bg', 1205, '500+', NULL, 92, 1, 7.0, 'active', 'prospect', 1, NULL, NULL, '2026-02-10', NULL, '2026-02-17 12:42:13', '2026-02-17 13:57:01'),
(2, 1, 'Anna Piasek', 'People Partner & HR Consultant', 'Savvy Venus / Invia CEE', 'Gdańsk', 'Poland', 'Central Europe', 'AP', '#7c3aed', 'https://www.linkedin.com/in/anna-piasek/', 9357, '500+', NULL, 88, 2, 8.0, 'active', 'prospect', 1, NULL, NULL, '2026-02-12', NULL, '2026-02-17 12:42:13', '2026-02-17 13:28:15'),
(3, 1, 'Evan Altizer', 'Software Outsourcing Advisor', 'Accelerance', 'Charlotte', 'USA', 'North America', 'EA', '#b84c1c', 'https://www.linkedin.com/in/evan-altizer-923786155/', 1780, '500+', NULL, 79, 3, 3.0, 'warm', 'contacted', 1, NULL, NULL, '2026-02-14', NULL, '2026-02-17 12:42:13', '2026-02-17 13:28:24'),
(4, 1, 'Herman Kulild Dragesund', 'Senior Project Manager', 'Gture', 'Oslo', 'Norway', 'Nordic', 'HD', '#1e4d6b', 'https://www.linkedin.com/in/herman-kulild-dragesund-574622158/?originalSubdomain=no', 246, '244', NULL, 71, 4, 3.5, 'cold', 'prospect', 1, NULL, NULL, '2026-02-15', NULL, '2026-02-17 12:42:13', '2026-02-17 13:28:04');

-- --------------------------------------------------------

--
-- Table structure for table `persona_briefs`
--

CREATE TABLE `persona_briefs` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `summary` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '2–3 sentence profile overview',
  `behavioral_signals` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Insights from LinkedIn/online activity',
  `outreach_strategy` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Full outreach strategy narrative',
  `outreach_hook` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Single strongest opening line for outreach',
  `persona_quote` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'Synthesised quote describing this persona',
  `version` tinyint NOT NULL DEFAULT '1',
  `generated_by_ai` tinyint(1) NOT NULL DEFAULT '0',
  `ai_model` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'e.g. claude-sonnet-4-5-20250929',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='The written intelligence brief for each persona. One-to-one with personas table.';

--
-- Dumping data for table `persona_briefs`
--

INSERT INTO `persona_briefs` (`id`, `persona_id`, `summary`, `behavioral_signals`, `outreach_strategy`, `outreach_hook`, `persona_quote`, `version`, `generated_by_ai`, `ai_model`, `created_at`, `updated_at`) VALUES
(1, 1, 'Moroccan-born entrepreneur based in Sofia, Bulgaria, operating at the crossroads of the Moroccan diaspora, Eastern European IT markets, and the Microsoft partner ecosystem. Runs IT Eco Systems Solutions Ltd. (founded Jan 2024) focused on cloud security, Microsoft 365 adoption, and NIS2 cybersecurity compliance. Simultaneously a freelance Microsoft Operations Manager and President of AMECO — a community organisation for Moroccans across Central and Eastern Europe.', 'Low LinkedIn posting frequency — not a content creator or thought leader by nature. Reposts HR/talent content (Bulgarian market) suggesting she is actively building or expanding a local team. Reposts Moroccan economic and investment content tied to national identity and diaspora business development. Operates more through real-world networks and community events than social media. Mutual connection with Mr. Ratul indicates cross-cultural professional networking.', 'Lead with AMECO community role — acknowledge the community dimension of her work before the commercial angle. Reference NIS2 compliance as a shared focus — her most recent investment of time signals where she is headed. Frame commission income as a way to monetise the network she already has with minimal added effort. A warm introduction via Mr. Ratul will massively outperform cold outreach. French or Arabic opener builds cultural trust immediately.', 'Reference her AMECO presidency specifically — it signals you understand the community dimension of her work, not just the commercial one.', 'A connector who has spent a decade building credibility within the Microsoft ecosystem while simultaneously constructing a community-based network across borders. She does not just sell — she convenes, facilitates, and leads. That is a rare combination in solo IT consulting.', 1, 0, NULL, '2026-02-17 14:32:17', '2026-02-17 14:32:17'),
(2, 2, 'Polish HR strategist and entrepreneur running three parallel tracks: full-time Tech People Partner at Invia CEE (Feb 2026), fractional HR consultancy via Savvy Venus targeting US minority-owned startups, and Head of Development at HITH Foundation in Bangladesh. Holds an MSc in HR from The Catholic University of America (3.9 GPA) and 8+ years of hands-on people operations and leadership. Visibly mission-driven — not just a service vendor.', 'Very active LinkedIn presence with 9,357 followers and 19 received recommendations — she has built real social capital. Reposts HR and Ops leadership content at COO level, suggesting she is positioning for fractional executive work beyond execution-level HR. Bangladesh focus is real and not performative — she is actively building infrastructure there through HITH Foundation and Savvy Venus talent pipeline. 73 mutual connections signals deep embedding in international and multicultural professional networks.', 'Anna is mission-driven and emotionally intelligent. She will immediately see through transactional framing. Lead with shared values — impact, empowerment, strategic growth. Position the partnership as a way to extend her reach without adding to her plate. Frame commission as passive income layered on existing client relationships — she is time-constrained with 3 active roles. Emphasise complementarity: your IT/ops services plus her HR expertise equals a fuller value proposition for her clients.', 'Open with a genuine reference to her HITH Foundation work — it immediately differentiates you from every other outreach she receives.', 'Anna does not just fill roles — she architects people systems. She thinks like a founder, operates like a COO, and mentors like someone who has deeply internalised Viktor Frankl. The rare HR professional whose referrals come attached with genuine client transformation stories.', 1, 0, NULL, '2026-02-17 14:32:17', '2026-02-17 14:32:17'),
(3, 3, 'Full-time Software Outsourcing Advisor at Accelerance — a 20+ year global outsourcing consultancy that has personally vetted the top 1% of software development firms across 40+ countries. His job is to sit between CTOs, VP Engineering and CIOs who need offshore or nearshore development teams, and Accelerance verified global partner network covering Latin America, Eastern Europe and South and Southeast Asia. Former professional American football player in Spain.', 'Travels to client and partner sites in person — recent posts from São Paulo and Medellín show he is a hands-on advisor. Publishes annual Global Software Outsourcing Rates and Trends Guide — high-value thought leadership positioning him as an authority. Actively tracking agentic AI development — sat through highly credible live demos of orchestrated AI development systems. Warm and narrative-style content about history, culture, and human stories in the places he visits — builds unusually deep audience trust.', 'Approach as a peer, not a lead source. Reference his São Paulo and Medellín field visit posts to show you have read his work. Explore whether Accelerance has an affiliate or referral partner programme before approaching Evan directly — he may be able to engage institutionally. Frame any partnership as complementary to his outsourcing advisory. Leverage mutual connection Aamir Qutub for a warm introduction.', 'Reference his recent Brazil or Medellín site visit post — it signals you follow his work closely and opens a genuine conversation about global delivery partnerships.', 'A rare combination in tech sales: genuinely curious, faith-grounded, field-tested in 100%-commission environments, and now orchestrating global software partnerships at a consultative level. He sells by listening first — and his LinkedIn posts read like travel journals with business takeaways.', 1, 0, NULL, '2026-02-17 14:32:17', '2026-02-17 14:32:17'),
(4, 4, 'Senior Project Manager at Gture — a small but growing Oslo-based digital delivery company of approximately 25 employees. Builds digital products and software for clients ranging from startups to large corporates using a hybrid model: local Norwegian project managers paired with a global partner network. Herman brings an engineering foundation from an MSc in Cybernetics and Robotics from NTNU into a project management and technical architecture role. Featured in the Trygg Båt IoT boat safety product launch.', 'Very low LinkedIn activity — 2 posts in recent history, 244 connections, 246 followers. This is typical of technical senior PMs in Scandinavian firms. Do not misread the silence as disengagement. Both posts celebrate team and project wins — zero self-promotion. Publicly tagged in the Securmark Scandinavia IoT boat safety product launch, signals Gture is landing meaningful safety-critical enterprise contracts. Gture explicitly uses Asian development partners for cost-efficient delivery alongside local PM.', 'Herman is not a decision-maker for business development. Approach Gture leadership commercially but use Herman as the technical validator and internal champion. Speak his language: architecture, delivery quality, team synergy. Connect on LinkedIn and lead with genuine interest in the Trygg Båt project or Gture AI development work. Build trust with Herman first — the path to a commercial partnership with Gture goes through him first, then to Gture leadership. Norwegian professional culture values directness, humility and substance over self-promotion.', 'Ask a specific technical question about the Trygg Båt architecture — it positions you as a peer and immediately builds credibility with an engineering-minded PM.', 'Herman is the technical brain behind Gture client deliveries. He is not a sales persona or a network builder — he is a quiet executor with an engineering mind who ends up on stage at product launches. The person you want delivering your partnership work, not just promising it.', 1, 0, NULL, '2026-02-17 14:32:17', '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_certifications`
--

CREATE TABLE `persona_certifications` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `issuer` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `issued_date` date DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `credential_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `credential_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Professional certifications. NIS2, Microsoft, Salesforce etc.';

--
-- Dumping data for table `persona_certifications`
--

INSERT INTO `persona_certifications` (`id`, `persona_id`, `name`, `issuer`, `issued_date`, `expiry_date`, `credential_id`, `credential_url`, `created_at`) VALUES
(1, 1, 'Fundamentals of NIS2 Directive — EU Cybersecurity Enhancement', 'Alison', '2025-11-01', NULL, '7127-54656496', NULL, '2026-02-17 14:32:17'),
(2, 2, 'Salesforce Certified Administrator (SCA)', 'Udemy', '2020-09-01', NULL, NULL, NULL, '2026-02-17 14:32:17'),
(3, 2, 'Global Collaboration Certificate', 'X-Culture', '2014-12-01', NULL, NULL, NULL, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_education`
--

CREATE TABLE `persona_education` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `institution` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `degree` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `field` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `grade` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_year` smallint DEFAULT NULL,
  `end_year` smallint DEFAULT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Education history. Degree + institution signals seniority and domain credibility.';

--
-- Dumping data for table `persona_education`
--

INSERT INTO `persona_education` (`id`, `persona_id`, `institution`, `degree`, `field`, `grade`, `start_year`, `end_year`, `description`, `sort_order`, `created_at`) VALUES
(1, 1, 'ESK École Supérieure de Kinésithérapie', 'Bachelor of Applied Science (BASc)', 'Kinesiotherapy / Kinesiotherapist', NULL, 2003, 2007, 'Healthcare background — kinesiotherapy. Career pivoted entirely to IT after graduation.', 1, '2026-02-17 14:32:17'),
(2, 2, 'The Catholic University of America', 'Master of Science (MSM)', 'Human Resources Management', '3.9 GPA', 2018, 2020, 'Capstone: Diversity & Inclusion Program: Creating Effective Organization. Research Day 2020: What does it take to create a meaningful organization? — inspired by Viktor Frankl.', 1, '2026-02-17 14:32:17'),
(3, 2, 'University of Gdańsk', 'Bachelor of Science (BS)', 'Economics', '4.5 GPA', 2012, 2015, 'Final thesis: Effectiveness of Human Resources in the Enterprise. Discovered interest in the human factor in organisations during first year.', 2, '2026-02-17 14:32:17'),
(4, 3, 'Tusculum University', 'Bachelor\'s Degree', 'English Language and Literature, General', NULL, 2014, 2018, 'Played football and competed in track and field. First job after graduation: recruiter at Insight Global.', 1, '2026-02-17 14:32:17'),
(5, 4, 'Norwegian University of Science and Technology (NTNU)', 'Master of Science (MS)', 'Cybernetics and Robotics', 'B+ average', 2016, 2021, 'Five-year integrated master\'s programme. Exchange year at University of British Columbia, Canada (2019–2020). Student rocket team (Propulse NTNU). Youth entrepreneurship mentor (ENT3R).', 1, '2026-02-17 14:32:17'),
(6, 4, 'The University of British Columbia', 'Exchange Year', 'Cybernetics and Robotics', NULL, 2019, 2020, 'One-year international exchange as part of NTNU MSc programme.', 2, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_experience`
--

CREATE TABLE `persona_experience` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `job_title` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `company` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `employment_type` enum('full-time','part-time','freelance','self-employed','internship','volunteer','other') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL COMMENT 'NULL = current role',
  `is_current` tinyint(1) NOT NULL DEFAULT '0',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `persona_experience`
--

INSERT INTO `persona_experience` (`id`, `persona_id`, `job_title`, `company`, `location`, `employment_type`, `start_date`, `end_date`, `is_current`, `description`, `sort_order`, `created_at`) VALUES
(1, 1, 'Principal CEO', 'IT Eco Systems Solutions Ltd.', 'Bulgaria', 'self-employed', '2024-01-01', NULL, 1, 'Founded and runs IT Eco Systems Solutions. Focus areas: Cybersecurity, Microsoft 365, Azure cloud solutions. Builds partnerships with European SMBs needing IT modernisation.', 1, '2026-02-17 14:32:17'),
(2, 1, 'Operations Manager', 'Microsoft', 'Remote', 'freelance', '2023-03-01', NULL, 1, 'Ongoing Operations Manager role as part of a 6+ year Microsoft freelance engagement. Manages performance, process, and team coordination across the Microsoft support ecosystem.', 2, '2026-02-17 14:32:17'),
(3, 1, 'Team Lead Manager', 'Microsoft', 'Remote', 'freelance', '2019-10-01', '2023-04-01', 0, 'Led and coordinated a remote team of 50 freelancer agents providing French-language Office 365 support for professionals. Responsibilities: recruiting, coaching, KPI delivery, daily performance management.', 3, '2026-02-17 14:32:17'),
(4, 1, 'President', 'AMECO — Community of Moroccans in Central & Eastern Europe', 'Bulgaria', 'volunteer', '2016-01-01', NULL, 1, 'Elected president of AMECO. Leads community initiatives helping Moroccans succeed in Eastern Europe. Oversees am-eco.org. Combines executive coaching, project coordination, and diaspora business development.', 4, '2026-02-17 14:32:17'),
(5, 1, 'Entrepreneur', 'Service Consulting', 'Sofia, Bulgaria', 'self-employed', '2019-09-01', NULL, 1, 'Independent consulting practice covering development planning, problem solving, and business advisory for SMB clients.', 5, '2026-02-17 14:32:17'),
(6, 1, 'Channel Development Specialist', 'Acronis', 'Bulgaria', 'full-time', '2019-10-01', '2020-01-01', 0, 'Short-term channel development role at Acronis. Focus: partner negotiations, development planning.', 6, '2026-02-17 14:32:17'),
(7, 2, 'Tech People Partner', 'Invia CEE x Travelplanet.pl x Wakacje.pl', 'Wroclaw / Remote', 'full-time', '2026-02-01', NULL, 1, 'Full-time Tech People Partner role covering the Invia CEE group. Remote-based.', 1, '2026-02-17 14:32:17'),
(8, 2, 'Head of Development and Organisational Growth', 'HITH Foundation', 'Bangladesh (Remote)', 'part-time', '2025-04-01', NULL, 1, 'Part-time leadership role at HITH Foundation. Striving to make unnoticed communities seen. Supports tea workers and their families in Bangladesh through structural and visibility improvements.', 2, '2026-02-17 14:32:17'),
(9, 2, 'Founder & CEO', 'Savvy Venus', 'Alexandria, Virginia, USA (Remote)', 'self-employed', '2023-08-01', NULL, 1, 'Founded Savvy Venus — HR, Marketing & Operations consultancy for minority-owned businesses in the US. Hired nearly 20 employees in 6 months for EU and US clients. Implemented automated hiring system. Built in-house Digital Marketing team delivering 5 projects.', 3, '2026-02-17 14:32:17'),
(10, 2, 'Human Resources Generalist', 'NG Logic', 'California, USA (Remote)', 'full-time', '2025-03-01', '2025-10-01', 0, 'Managed end-to-end employee lifecycle for globally distributed teams. US payroll and benefits. Dual-entity HR compliance (US and Poland). Revamped onboarding achieving 4.8/5 employee experience rating. Organised AI workshop based on ROI analysis.', 4, '2026-02-17 14:32:17'),
(11, 2, 'Human Resources Consultant', 'Algorizin', 'New York (Remote)', 'freelance', '2023-09-01', '2024-06-01', 0, 'Advised on hiring strategy and HR process design. Participated in investment decision-making by assessing talent risks. Consulted on HR technology adoption and compensation structures.', 5, '2026-02-17 14:32:17'),
(12, 2, 'People & Operations Manager', 'Algorizin', 'New York Metropolitan Area', 'full-time', '2021-03-01', '2023-08-01', 0, 'Led team of 4 across HR, talent acquisition, payroll and customer experience. Reduced monthly operational expenses by $2,500 through automation and vendor negotiations. Implemented data-driven KPI tracking. Coordinated 2-month team trip to Thailand.', 6, '2026-02-17 14:32:17'),
(13, 2, 'Talent Acquisition & Retention Lead', 'Algorizin', 'New York Metropolitan Area', 'full-time', '2020-08-01', '2021-02-01', 0, 'Generated 50% of leads for Algorizin first cohort. Utilised Boolean search for sourcing. Mentored and prepared immigrant talent for the US job market.', 7, '2026-02-17 14:32:17'),
(14, 3, 'Software Outsourcing Advisor', 'Accelerance', 'Charlotte, NC (Remote)', 'full-time', '2023-01-01', NULL, 1, 'Helps software engineering leaders establish successful partnerships with vetted engineering teams across 40+ countries. Focuses on Latin America, Eastern Europe, South & Southeast Asia. Publishes annual Global Software Outsourcing Rates and Trends Guide.', 1, '2026-02-17 14:32:17'),
(15, 3, 'Salesperson', 'The Trailer Connection', 'Indian Trail, NC', 'full-time', '2020-04-01', '2023-01-01', 0, 'Worked in father\'s business buying and selling semi trailers (dry vans, reefers, flatbeds). 100% commission. Spent all day on the phone or driving to inspect equipment.', 2, '2026-02-17 14:32:17'),
(16, 3, 'Professional Athlete — Wide Receiver', 'LG OLED Las Rozas Black Demons', 'Las Rozas de Madrid, Spain', 'full-time', '2019-01-01', '2020-03-01', 0, 'Salaried import Wide Receiver for American football team in Madrid. Led team to first ever Spanish Bowl in 2019. Led league in scoring. Attended Spanish school 3–4 times per week. Coached junior team before every practice.', 3, '2026-02-17 14:32:17'),
(17, 3, 'Seasonal HR — Recruiter', 'Samaritan\'s Purse', 'Charlotte, NC', 'full-time', '2019-08-01', '2019-12-01', 0, 'Responsible for hiring over 110 seasonal night-shift employees in 4 months for Operation Christmas Child. Managed the team during the 4-week project. Over 1 million shoeboxes filled with gifts sent to impoverished children worldwide.', 4, '2026-02-17 14:32:17'),
(18, 3, 'Recruiter', 'Insight Global', 'Greater Atlanta Area', 'full-time', '2018-06-01', '2019-01-01', 0, 'First job out of college. 30 calls per day, suit and tie, 7 new candidate contacts daily, 5 in-house interviews per week minimum. Specialised in IT, accounting, finance and engineering staffing for Fortune 1000 clients.', 5, '2026-02-17 14:32:17'),
(19, 4, 'Senior Project Manager', 'Gture', 'Oslo, Norway (On-site)', 'full-time', '2024-06-01', NULL, 1, 'Promoted to Senior PM at Gture. Skills: Project management, technical architecture, agile delivery. Featured in Trygg Båt IoT boat safety product launch — a partnership between Securmark Scandinavia, Fell Tech, and Gture.', 1, '2026-02-17 14:32:17'),
(20, 4, 'Project Manager', 'Gture', 'Oslo, Norway', 'full-time', '2022-08-01', '2024-06-01', 0, 'Project Manager at Gture, delivering digital products for clients across startup to corporate scale. Worked with Gture\'s globally distributed development partner network.', 2, '2026-02-17 14:32:17'),
(21, 4, 'Summer Intern — Vessel Optimisation', 'Western Bulk', 'Oslo, Norway', 'internship', '2021-06-01', '2021-08-01', 0, 'Data analysis of ship attributes affecting performance. Analysed relationship between dry-dock intervals and negative P&L variance. Developed weather factor models. Used Excel, Python and Power BI.', 3, '2026-02-17 14:32:17'),
(22, 4, 'Mentor', 'ENT3R Trondheim', 'Trondheim, Norway', 'part-time', '2020-05-01', '2021-05-01', 0, 'Youth entrepreneurship mentor. Supported students in early-stage career development and entrepreneurial thinking.', 4, '2026-02-17 14:32:17'),
(23, 4, 'Control Engineer', 'Propulse NTNU', 'Trondheim, Norway', 'part-time', '2018-09-01', '2019-07-01', 0, 'Student rocket team. Worked with electronics and control systems for experimental rocket projects at NTNU.', 5, '2026-02-17 14:32:17'),
(24, 4, 'Mentor', 'ENT3R Trondheim', 'Trondheim, Norway', 'part-time', '2018-05-01', '2019-05-01', 0, 'First mentorship term at ENT3R. Youth entrepreneurship programme at NTNU.', 6, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_gaps`
--

CREATE TABLE `persona_gaps` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `gap` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='What the persona lacks — delivery capacity, pipeline, tech expertise. Informs partnership pitch.';

--
-- Dumping data for table `persona_gaps`
--

INSERT INTO `persona_gaps` (`id`, `persona_id`, `gap`, `sort_order`, `created_at`) VALUES
(1, 1, 'Solo operator — limited delivery capacity for larger project scopes', 1, '2026-02-17 14:32:17'),
(2, 1, 'IT Eco Systems is very young (founded Jan 2024) — enterprise pipeline still maturing', 2, '2026-02-17 14:32:17'),
(3, 1, 'Background is support and operations, not pure sales — may welcome revenue-sharing that reduces sales burden', 3, '2026-02-17 14:32:17'),
(4, 1, 'Low LinkedIn visibility (1,205 followers) — not a high-profile content creator', 4, '2026-02-17 14:32:17'),
(5, 2, 'Currently employed full-time at Invia CEE (Feb 2026) — Savvy Venus bandwidth is constrained', 1, '2026-02-17 14:32:17'),
(6, 2, 'Savvy Venus is a micro-business (3 employees) — delivery capacity limited without partners', 2, '2026-02-17 14:32:17'),
(7, 2, 'HR-only positioning — clients who need IT, finance or legal services require additional referrals', 3, '2026-02-17 14:32:17'),
(8, 3, 'Full-time Accelerance employee — may have constraints on independent commission arrangements', 1, '2026-02-17 14:32:17'),
(9, 3, 'Focused exclusively on software engineering teams — no cloud, cybersecurity, M365 or HR angle', 2, '2026-02-17 14:32:17'),
(10, 3, 'Mid-tier LinkedIn following (1,780) — influence is real but narrower than Anna', 3, '2026-02-17 14:32:17'),
(11, 4, 'Salaried employee at Gture — not positioned for direct independent commission arrangements', 1, '2026-02-17 14:32:17'),
(12, 4, 'Very low LinkedIn presence (244 connections) — not a lead generator independently', 2, '2026-02-17 14:32:17'),
(13, 4, 'Not a business development decision-maker — commercial decisions go through Gture leadership', 3, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_motivations`
--

CREATE TABLE `persona_motivations` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `motivation` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Core motivations and values per persona. Drives outreach personalisation.';

--
-- Dumping data for table `persona_motivations`
--

INSERT INTO `persona_motivations` (`id`, `persona_id`, `motivation`, `sort_order`, `created_at`) VALUES
(1, 1, 'Building bridges between the Moroccan diaspora and Eastern European business ecosystems', 1, '2026-02-17 14:32:17'),
(2, 1, 'Community leadership — AMECO presidency is core to identity, not just networking', 2, '2026-02-17 14:32:17'),
(3, 1, 'Expanding into cybersecurity — NIS2 compliance is her most recent investment (Nov 2025)', 3, '2026-02-17 14:32:17'),
(4, 1, 'Growing IT Eco Systems from a solo consultancy into something durable', 4, '2026-02-17 14:32:17'),
(5, 2, 'Mission-first: found her true calling in 2025 through HITH Foundation work in Bangladesh', 1, '2026-02-17 14:32:17'),
(6, 2, 'Empowering minority entrepreneurs and female talent from developing economies', 2, '2026-02-17 14:32:17'),
(7, 2, 'Turning HR into a strategic growth engine — resents transactional HR positioning', 3, '2026-02-17 14:32:17'),
(8, 2, 'Evangelising Bangladesh as an underrated talent market vs India and Philippines', 4, '2026-02-17 14:32:17'),
(9, 2, 'Trajectory toward Fractional CPO — executive ambition beyond execution-level HR', 5, '2026-02-17 14:32:17'),
(10, 3, 'Faith-driven service — Follower of Jesus Christ leads his LinkedIn bio, shapes how he sells', 1, '2026-02-17 14:32:17'),
(11, 3, 'Genuine curiosity about the world — travels to Brazil, Medellín, partner sites in person', 2, '2026-02-17 14:32:17'),
(12, 3, 'Excellence in craft — meticulous about process quality and people-first outsourcing', 3, '2026-02-17 14:32:17'),
(13, 3, 'Tracking agentic AI development seriously — sat through credible live demos of orchestrated dev systems', 4, '2026-02-17 14:32:17'),
(14, 4, 'Engineering problem-solving — approaches PM technically, not just as process management', 1, '2026-02-17 14:32:17'),
(15, 4, 'Collaborative delivery — LinkedIn posts celebrate team wins, zero self-promotion', 2, '2026-02-17 14:32:17'),
(16, 4, 'Mentorship — twice volunteered as ENT3R youth entrepreneurship mentor', 3, '2026-02-17 14:32:17'),
(17, 4, 'Gture mission — connecting Dreamers with Doers resonates with his builder identity', 4, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_skills`
--

CREATE TABLE `persona_skills` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `skill` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Verified skills per persona. Used in persona brief and matching signals.';

--
-- Dumping data for table `persona_skills`
--

INSERT INTO `persona_skills` (`id`, `persona_id`, `skill`, `sort_order`, `created_at`) VALUES
(21, 1, 'Microsoft 365 Administration', 1, '2026-02-17 14:32:17'),
(22, 1, 'Azure Cloud Solutions', 2, '2026-02-17 14:32:17'),
(23, 1, 'Cybersecurity — NIS2 Directive', 3, '2026-02-17 14:32:17'),
(24, 1, 'Remote Team Leadership (50+ people)', 4, '2026-02-17 14:32:17'),
(25, 1, 'Channel Development & Partner Sales', 5, '2026-02-17 14:32:17'),
(26, 1, 'Multilingual: French, Arabic, Bulgarian', 6, '2026-02-17 14:32:17'),
(27, 1, 'Technical Support & Helpdesk Ops', 7, '2026-02-17 14:32:17'),
(28, 1, 'Recruitment & Coaching', 8, '2026-02-17 14:32:17'),
(29, 2, 'End-to-end Talent Acquisition', 1, '2026-02-17 14:32:17'),
(30, 2, 'HR Systems — PeopleForce / HRIS', 2, '2026-02-17 14:32:17'),
(31, 2, 'US & EU Payroll & Compliance', 3, '2026-02-17 14:32:17'),
(32, 2, 'Salesforce Administrator (Certified)', 4, '2026-02-17 14:32:17'),
(33, 2, 'Bangladesh & South Asia Talent Market', 5, '2026-02-17 14:32:17'),
(34, 2, 'Performance Management & KPIs', 6, '2026-02-17 14:32:17'),
(35, 2, 'Organisational Design & Change Mgmt', 7, '2026-02-17 14:32:17'),
(36, 2, 'AI Tools for HR Workflows', 8, '2026-02-17 14:32:17'),
(37, 2, 'Boolean Search & Advanced Sourcing', 9, '2026-02-17 14:32:17'),
(38, 3, 'Global Software Outsourcing Strategy', 1, '2026-02-17 14:32:17'),
(39, 3, 'Partner Vetting — 40+ Countries', 2, '2026-02-17 14:32:17'),
(40, 3, 'Consultative B2B Sales', 3, '2026-02-17 14:32:17'),
(41, 3, 'Outsourcing Rates & Trends Analysis', 4, '2026-02-17 14:32:17'),
(42, 3, 'Agentic AI Development Awareness', 5, '2026-02-17 14:32:17'),
(43, 3, 'Nearshore & Offshore Engagement Mgmt', 6, '2026-02-17 14:32:17'),
(44, 4, 'Technical Project Management', 1, '2026-02-17 14:32:17'),
(45, 4, 'Technical Architecture', 2, '2026-02-17 14:32:17'),
(46, 4, 'IoT Product Delivery', 3, '2026-02-17 14:32:17'),
(47, 4, 'Python / Power BI / Excel Analytics', 4, '2026-02-17 14:32:17'),
(48, 4, 'Global Dev Team Management', 5, '2026-02-17 14:32:17'),
(49, 4, 'Agile / Scrum Delivery', 6, '2026-02-17 14:32:17'),
(50, 4, 'Control Systems & Robotics (Academic)', 7, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_tags`
--

CREATE TABLE `persona_tags` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `tag` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Short display tags per persona. 2–5 per persona. Used for filtering and persona cards.';

--
-- Dumping data for table `persona_tags`
--

INSERT INTO `persona_tags` (`id`, `persona_id`, `tag`, `sort_order`, `created_at`) VALUES
(13, 1, 'IT Entrepreneur', 1, '2026-02-17 14:32:17'),
(14, 1, 'Microsoft Partner', 2, '2026-02-17 14:32:17'),
(15, 1, 'Community Leader', 3, '2026-02-17 14:32:17'),
(16, 1, 'Cybersecurity', 4, '2026-02-17 14:32:17'),
(17, 1, 'CEE Network', 5, '2026-02-17 14:32:17'),
(18, 2, 'HR Consultant', 1, '2026-02-17 14:32:17'),
(19, 2, 'Startup Operator', 2, '2026-02-17 14:32:17'),
(20, 2, 'Fractional CPO', 3, '2026-02-17 14:32:17'),
(21, 2, 'Social Entrepreneur', 4, '2026-02-17 14:32:17'),
(22, 2, 'Bangladesh Market', 5, '2026-02-17 14:32:17'),
(23, 3, 'Global Outsourcing', 1, '2026-02-17 14:32:17'),
(24, 3, 'Sales Professional', 2, '2026-02-17 14:32:17'),
(25, 3, 'LatAm + CEE + Asia', 3, '2026-02-17 14:32:17'),
(26, 4, 'Digital Delivery', 1, '2026-02-17 14:32:17'),
(27, 4, 'Cybernetics & Robotics', 2, '2026-02-17 14:32:17'),
(28, 4, 'Nordic Tech', 3, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `persona_values`
--

CREATE TABLE `persona_values` (
  `id` int NOT NULL,
  `persona_id` int DEFAULT NULL,
  `value_prop` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Value propositions this persona brings — network access, credibility, client base, etc.';

--
-- Dumping data for table `persona_values`
--

INSERT INTO `persona_values` (`id`, `persona_id`, `value_prop`, `sort_order`, `created_at`) VALUES
(1, 1, 'Deep Microsoft 365 and Azure technical credibility — 6+ years hands-on', 1, '2026-02-17 14:32:17'),
(2, 1, 'AMECO network — access to Moroccan diaspora entrepreneurs across Central and Eastern Europe', 2, '2026-02-17 14:32:17'),
(3, 1, 'NIS2 compliance awareness — timely given EU cybersecurity mandates now in force', 3, '2026-02-17 14:32:17'),
(4, 1, 'Multilingual and multicultural — ideal for cross-border or international client accounts', 4, '2026-02-17 14:32:17'),
(5, 2, 'Active SMB and startup client base — every client is a potential IT/cloud services lead', 1, '2026-02-17 14:32:17'),
(6, 2, 'Bangladesh and South Asia talent pipeline — niche market advantage for cost-sensitive clients', 2, '2026-02-17 14:32:17'),
(7, 2, '9,357 LinkedIn followers and 19 glowing recommendations — high-trust referrals carry real weight', 3, '2026-02-17 14:32:17'),
(8, 2, 'Multi-geography experience across US, EU, Bangladesh and Nepal — ideal for cross-border accounts', 4, '2026-02-17 14:32:17'),
(9, 2, 'Founder-level C-suite trust — recommended as future Fractional CPO by direct reports', 5, '2026-02-17 14:32:17'),
(10, 3, 'Daily access to CTOs and VP Engineering actively investing in outsourcing — highest-value lead pool', 1, '2026-02-17 14:32:17'),
(11, 3, 'Eastern Europe in Accelerance coverage area — geographic overlap with CEE prospects', 2, '2026-02-17 14:32:17'),
(12, 3, 'Proven 100%-commission sales experience — understands and respects referral economics deeply', 3, '2026-02-17 14:32:17'),
(13, 3, 'Publishes annual outsourcing rates guide — established thought leadership credibility', 4, '2026-02-17 14:32:17'),
(14, 4, 'Norwegian and Nordic enterprise client relationships — high-value, high-trust market', 1, '2026-02-17 14:32:17'),
(15, 4, 'Technical delivery credibility — IoT, mobile, web, AI integration via Gture.ai', 2, '2026-02-17 14:32:17'),
(16, 4, 'Gture already operates global delivery model — culturally aligned with outsourcing partnerships', 3, '2026-02-17 14:32:17'),
(17, 4, 'Internal champion role — technically trusted by Gture leadership, ideal internal advocate', 4, '2026-02-17 14:32:17');

-- --------------------------------------------------------

--
-- Table structure for table `raw_profiles`
--

CREATE TABLE `raw_profiles` (
  `id` int NOT NULL,
  `submitted_by` int DEFAULT NULL,
  `source` enum('paste','upload','linkedin_url','manual','api') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'paste',
  `raw_text` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'The full pasted or extracted profile text',
  `source_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'LinkedIn URL if provided',
  `file_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Original filename if uploaded',
  `file_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'pdf | txt | docx etc.',
  `char_count` int DEFAULT NULL COMMENT 'Character count of raw_text',
  `detected_language` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ISO language code e.g. en, fr, ar',
  `extracted_name` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `extracted_role` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `extracted_company` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `extracted_location` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `extracted_linkedin_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Raw input profile text. Every paste/upload stored permanently. Source of truth before AI processing.';

--
-- Dumping data for table `raw_profiles`
--

INSERT INTO `raw_profiles` (`id`, `submitted_by`, `source`, `raw_text`, `source_url`, `file_name`, `file_type`, `char_count`, `detected_language`, `extracted_name`, `extracted_role`, `extracted_company`, `extracted_location`, `extracted_linkedin_url`, `created_at`) VALUES
(4, 1, 'paste', 'sdfddsf', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-02-18 07:43:38');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int NOT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `org_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Company or team name',
  `role` enum('admin','user','viewer') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `avatar_url` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `timezone` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UTC',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_login_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Operators of the Partner Intel tool. Multi-tenant ready.';

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `full_name`, `org_name`, `role`, `avatar_url`, `timezone`, `is_active`, `created_at`, `updated_at`, `last_login_at`) VALUES
(1, 'admin@partnerintel.io', 'Admin User', NULL, 'admin', NULL, 'UTC', 1, '2026-02-18 07:50:28', '2026-02-18 07:50:28', NULL);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_analysis_summary`
-- (See below for the actual view)
--
CREATE TABLE `v_analysis_summary` (
`ai_model` varchar(80)
,`analysis_id` int
,`archetype_label` varchar(120)
,`char_count` int
,`closest_persona_avatar` char(2)
,`closest_persona_color` char(7)
,`closest_persona_name` varchar(160)
,`created_at` timestamp
,`is_saved` tinyint(1)
,`outreach_hook` varchar(500)
,`overall_score` tinyint
,`personas_count` tinyint
,`processing_ms` int
,`profile_company` varchar(160)
,`profile_location` varchar(160)
,`profile_name` varchar(160)
,`profile_role` varchar(160)
,`profile_source` enum('paste','upload','linkedin_url','manual','api')
,`run_by_name` varchar(120)
,`short_analysis` text
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_outreach_pipeline`
-- (See below for the actual view)
--
CREATE TABLE `v_outreach_pipeline` (
`accent_color` char(7)
,`assigned_to_name` varchar(120)
,`avatar_initials` char(2)
,`company` varchar(160)
,`fit_score` tinyint
,`full_name` varchar(160)
,`id` int
,`last_activity_date` datetime
,`last_channel` enum('linkedin_dm','email','phone','mutual_intro','event','other')
,`last_outcome` enum('sent','opened','replied','meeting_booked','declined','no_response','bounced')
,`linkedin_url` text
,`next_action` varchar(255)
,`next_action_date` date
,`partner_status` enum('prospect','contacted','in_discussion','active','paused','rejected')
,`role` varchar(160)
,`total_activities` bigint
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_persona_summary`
-- (See below for the actual view)
--
CREATE TABLE `v_persona_summary` (
`accent_color` char(7)
,`added_date` date
,`archetype_label` varchar(120)
,`archetype_slug` varchar(80)
,`avatar_initials` char(2)
,`brief_summary` text
,`company` varchar(160)
,`fit_score` tinyint
,`full_name` varchar(160)
,`id` int
,`is_seed` tinyint(1)
,`linkedin_connections` varchar(20)
,`linkedin_followers` int
,`location_city` varchar(100)
,`location_country` varchar(100)
,`location_region` varchar(100)
,`outreach_hook` varchar(500)
,`partner_status` enum('prospect','contacted','in_discussion','active','paused','rejected')
,`role` varchar(160)
,`status` enum('active','warm','cold','archived')
,`tags` text
,`years_experience` decimal(4,1)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_top_matches`
-- (See below for the actual view)
--
CREATE TABLE `v_top_matches` (
`analysis_id` int
,`archetype_label` varchar(120)
,`candidate_company` varchar(160)
,`candidate_name` varchar(160)
,`candidate_role` varchar(160)
,`closest_persona` varchar(160)
,`created_at` timestamp
,`overall_score` tinyint
,`persona_color` char(7)
,`short_analysis` text
,`source` enum('paste','upload','linkedin_url','manual','api')
);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `activity_log`
--
ALTER TABLE `activity_log`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_activity_log_user` (`user_id`),
  ADD KEY `idx_activity_log_action` (`action`),
  ADD KEY `idx_activity_log_entity` (`entity_type`,`entity_id`),
  ADD KEY `idx_activity_log_created_at` (`created_at` DESC);

--
-- Indexes for table `analyses`
--
ALTER TABLE `analyses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_analyses_raw_profile` (`raw_profile_id`),
  ADD KEY `idx_analyses_run_by` (`run_by`),
  ADD KEY `idx_analyses_overall_score` (`overall_score` DESC),
  ADD KEY `idx_analyses_created_at` (`created_at` DESC),
  ADD KEY `idx_analyses_is_saved` (`is_saved`),
  ADD KEY `fk_analyses_archetype` (`archetype_id`),
  ADD KEY `fk_analyses_closest_persona` (`closest_persona_id`),
  ADD KEY `fk_analyses_promoted_persona` (`promoted_persona_id`);

--
-- Indexes for table `analysis_approach_steps`
--
ALTER TABLE `analysis_approach_steps`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_approach_steps_analysis` (`analysis_id`);

--
-- Indexes for table `analysis_persona_scores`
--
ALTER TABLE `analysis_persona_scores`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_aps_score` (`score` DESC),
  ADD KEY `fk_aps_persona` (`persona_id`),
  ADD KEY `analysis_id` (`analysis_id`);

--
-- Indexes for table `analysis_red_flags`
--
ALTER TABLE `analysis_red_flags`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_analysis_red_flags_analysis` (`analysis_id`);

--
-- Indexes for table `analysis_strengths`
--
ALTER TABLE `analysis_strengths`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_analysis_strengths_analysis` (`analysis_id`);

--
-- Indexes for table `archetypes`
--
ALTER TABLE `archetypes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_archetypes_created_by` (`created_by`);

--
-- Indexes for table `generated_briefs`
--
ALTER TABLE `generated_briefs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_generated_briefs_saved` (`is_saved_as_persona`),
  ADD KEY `fk_generated_briefs_persona` (`saved_persona_id`),
  ADD KEY `fk_generated_briefs_analysis` (`analysis_id`);

--
-- Indexes for table `generated_brief_gaps`
--
ALTER TABLE `generated_brief_gaps`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_gb_gaps_brief` (`brief_id`);

--
-- Indexes for table `generated_brief_motivations`
--
ALTER TABLE `generated_brief_motivations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_gb_motivations_brief` (`brief_id`);

--
-- Indexes for table `generated_brief_skills`
--
ALTER TABLE `generated_brief_skills`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_gb_skills_brief` (`brief_id`);

--
-- Indexes for table `generated_brief_values`
--
ALTER TABLE `generated_brief_values`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_gb_values_brief` (`brief_id`);

--
-- Indexes for table `mutual_connections`
--
ALTER TABLE `mutual_connections`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_mutual_connections_contact` (`contact_id`),
  ADD KEY `fk_mutual_connections_user` (`created_by`);

--
-- Indexes for table `outreach_activities`
--
ALTER TABLE `outreach_activities`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_outreach_activities_contact` (`contact_id`),
  ADD KEY `idx_outreach_activities_performed` (`performed_by`),
  ADD KEY `idx_outreach_activities_date` (`activity_date` DESC),
  ADD KEY `idx_outreach_activities_outcome` (`outcome`);

--
-- Indexes for table `outreach_contacts`
--
ALTER TABLE `outreach_contacts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_outreach_contacts_persona` (`persona_id`),
  ADD KEY `idx_outreach_contacts_status` (`partner_status`),
  ADD KEY `idx_outreach_contacts_assigned_to` (`assigned_to`),
  ADD KEY `idx_outreach_contacts_next_action` (`next_action_date`),
  ADD KEY `fk_outreach_contacts_analysis` (`analysis_id`),
  ADD KEY `fk_outreach_contacts_created_by` (`created_by`);

--
-- Indexes for table `personas`
--
ALTER TABLE `personas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_personas_status` (`status`),
  ADD KEY `idx_personas_partner_status` (`partner_status`),
  ADD KEY `idx_personas_archetype` (`archetype_id`),
  ADD KEY `idx_personas_fit_score` (`fit_score` DESC),
  ADD KEY `idx_personas_created_by` (`created_by`),
  ADD KEY `idx_personas_location` (`location_country`,`location_region`),
  ADD KEY `fk_personas_source_analysis` (`source_analysis_id`);
ALTER TABLE `personas` ADD FULLTEXT KEY `ft_personas_name` (`full_name`);

--
-- Indexes for table `persona_briefs`
--
ALTER TABLE `persona_briefs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_persona_briefs_persona` (`persona_id`);

--
-- Indexes for table `persona_certifications`
--
ALTER TABLE `persona_certifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_certs_persona` (`persona_id`);

--
-- Indexes for table `persona_education`
--
ALTER TABLE `persona_education`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_edu_persona` (`persona_id`);

--
-- Indexes for table `persona_experience`
--
ALTER TABLE `persona_experience`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_exp_persona` (`persona_id`),
  ADD KEY `idx_persona_exp_current` (`persona_id`,`is_current`);

--
-- Indexes for table `persona_gaps`
--
ALTER TABLE `persona_gaps`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_gaps_persona` (`persona_id`);

--
-- Indexes for table `persona_motivations`
--
ALTER TABLE `persona_motivations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_motivations_persona` (`persona_id`);

--
-- Indexes for table `persona_skills`
--
ALTER TABLE `persona_skills`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_persona_skills_persona` (`persona_id`);
ALTER TABLE `persona_skills` ADD FULLTEXT KEY `ft_persona_skills` (`skill`);

--
-- Indexes for table `persona_tags`
--
ALTER TABLE `persona_tags`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_tags_tag` (`tag`),
  ADD KEY `fk_persona_tags_persona` (`persona_id`);

--
-- Indexes for table `persona_values`
--
ALTER TABLE `persona_values`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_persona_values_persona` (`persona_id`);

--
-- Indexes for table `raw_profiles`
--
ALTER TABLE `raw_profiles`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_raw_profiles_source` (`source`),
  ADD KEY `idx_raw_profiles_created_at` (`created_at` DESC);
ALTER TABLE `raw_profiles` ADD FULLTEXT KEY `ft_raw_profiles_text` (`raw_text`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `activity_log`
--
ALTER TABLE `activity_log`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `analyses`
--
ALTER TABLE `analyses`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `analysis_approach_steps`
--
ALTER TABLE `analysis_approach_steps`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `analysis_persona_scores`
--
ALTER TABLE `analysis_persona_scores`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `analysis_red_flags`
--
ALTER TABLE `analysis_red_flags`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `analysis_strengths`
--
ALTER TABLE `analysis_strengths`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `archetypes`
--
ALTER TABLE `archetypes`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `generated_briefs`
--
ALTER TABLE `generated_briefs`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `generated_brief_gaps`
--
ALTER TABLE `generated_brief_gaps`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `generated_brief_motivations`
--
ALTER TABLE `generated_brief_motivations`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `generated_brief_skills`
--
ALTER TABLE `generated_brief_skills`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `generated_brief_values`
--
ALTER TABLE `generated_brief_values`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `mutual_connections`
--
ALTER TABLE `mutual_connections`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `outreach_activities`
--
ALTER TABLE `outreach_activities`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `outreach_contacts`
--
ALTER TABLE `outreach_contacts`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `personas`
--
ALTER TABLE `personas`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `persona_briefs`
--
ALTER TABLE `persona_briefs`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `persona_certifications`
--
ALTER TABLE `persona_certifications`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `persona_education`
--
ALTER TABLE `persona_education`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `persona_experience`
--
ALTER TABLE `persona_experience`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;

--
-- AUTO_INCREMENT for table `persona_gaps`
--
ALTER TABLE `persona_gaps`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `persona_motivations`
--
ALTER TABLE `persona_motivations`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `persona_skills`
--
ALTER TABLE `persona_skills`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=51;

--
-- AUTO_INCREMENT for table `persona_tags`
--
ALTER TABLE `persona_tags`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- AUTO_INCREMENT for table `persona_values`
--
ALTER TABLE `persona_values`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `raw_profiles`
--
ALTER TABLE `raw_profiles`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

-- --------------------------------------------------------

--
-- Structure for view `v_analysis_summary`
--
DROP TABLE IF EXISTS `v_analysis_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_analysis_summary`  AS SELECT `an`.`id` AS `analysis_id`, `an`.`overall_score` AS `overall_score`, `an`.`short_analysis` AS `short_analysis`, `an`.`outreach_hook` AS `outreach_hook`, `an`.`archetype_label` AS `archetype_label`, `an`.`is_saved` AS `is_saved`, `an`.`created_at` AS `created_at`, `an`.`ai_model` AS `ai_model`, `an`.`personas_count` AS `personas_count`, `an`.`processing_ms` AS `processing_ms`, `rp`.`extracted_name` AS `profile_name`, `rp`.`extracted_role` AS `profile_role`, `rp`.`extracted_company` AS `profile_company`, `rp`.`extracted_location` AS `profile_location`, `rp`.`source` AS `profile_source`, `rp`.`char_count` AS `char_count`, `cp`.`full_name` AS `closest_persona_name`, `cp`.`avatar_initials` AS `closest_persona_avatar`, `cp`.`accent_color` AS `closest_persona_color`, `u`.`full_name` AS `run_by_name` FROM (((`analyses` `an` join `raw_profiles` `rp` on((`rp`.`id` = `an`.`raw_profile_id`))) join `users` `u` on((`u`.`id` = `an`.`run_by`))) left join `personas` `cp` on((`cp`.`id` = `an`.`closest_persona_id`))) ;

-- --------------------------------------------------------

--
-- Structure for view `v_outreach_pipeline`
--
DROP TABLE IF EXISTS `v_outreach_pipeline`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_outreach_pipeline`  AS SELECT `oc`.`id` AS `id`, `oc`.`full_name` AS `full_name`, `oc`.`role` AS `role`, `oc`.`company` AS `company`, `oc`.`partner_status` AS `partner_status`, `oc`.`fit_score` AS `fit_score`, `oc`.`next_action` AS `next_action`, `oc`.`next_action_date` AS `next_action_date`, `oc`.`linkedin_url` AS `linkedin_url`, `p`.`avatar_initials` AS `avatar_initials`, `p`.`accent_color` AS `accent_color`, `u`.`full_name` AS `assigned_to_name`, `la`.`channel` AS `last_channel`, `la`.`outcome` AS `last_outcome`, `la`.`activity_date` AS `last_activity_date`, count(`act`.`id`) AS `total_activities` FROM ((((`outreach_contacts` `oc` left join `personas` `p` on((`p`.`id` = `oc`.`persona_id`))) left join `users` `u` on((`u`.`id` = `oc`.`assigned_to`))) left join `outreach_activities` `act` on((`act`.`contact_id` = `oc`.`id`))) left join `outreach_activities` `la` on((`la`.`id` = (select `outreach_activities`.`id` from `outreach_activities` where (`outreach_activities`.`contact_id` = `oc`.`id`) order by `outreach_activities`.`activity_date` desc limit 1)))) WHERE (`oc`.`partner_status` <> 'rejected') GROUP BY `oc`.`id`, `oc`.`full_name`, `oc`.`role`, `oc`.`company`, `oc`.`partner_status`, `oc`.`fit_score`, `oc`.`next_action`, `oc`.`next_action_date`, `oc`.`linkedin_url`, `p`.`avatar_initials`, `p`.`accent_color`, `u`.`full_name`, `la`.`channel`, `la`.`outcome`, `la`.`activity_date` ORDER BY field(`oc`.`partner_status`,'in_discussion','contacted','prospect','active','paused') ASC, `oc`.`next_action_date` ASC ;

-- --------------------------------------------------------

--
-- Structure for view `v_persona_summary`
--
DROP TABLE IF EXISTS `v_persona_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_persona_summary`  AS SELECT `p`.`id` AS `id`, `p`.`full_name` AS `full_name`, `p`.`role` AS `role`, `p`.`company` AS `company`, `p`.`location_city` AS `location_city`, `p`.`location_country` AS `location_country`, `p`.`location_region` AS `location_region`, `p`.`avatar_initials` AS `avatar_initials`, `p`.`accent_color` AS `accent_color`, `p`.`linkedin_followers` AS `linkedin_followers`, `p`.`linkedin_connections` AS `linkedin_connections`, `p`.`fit_score` AS `fit_score`, `p`.`years_experience` AS `years_experience`, `p`.`status` AS `status`, `p`.`partner_status` AS `partner_status`, `p`.`is_seed` AS `is_seed`, `p`.`added_date` AS `added_date`, `a`.`label` AS `archetype_label`, `a`.`slug` AS `archetype_slug`, `pb`.`summary` AS `brief_summary`, `pb`.`outreach_hook` AS `outreach_hook`, group_concat(distinct `pt`.`tag` order by `pt`.`sort_order` ASC separator ', ') AS `tags` FROM (((`personas` `p` left join `archetypes` `a` on((`a`.`id` = `p`.`archetype_id`))) left join `persona_briefs` `pb` on((`pb`.`persona_id` = `p`.`id`))) left join `persona_tags` `pt` on((`pt`.`persona_id` = `p`.`id`))) WHERE (`p`.`status` <> 'archived') GROUP BY `p`.`id`, `p`.`full_name`, `p`.`role`, `p`.`company`, `p`.`location_city`, `p`.`location_country`, `p`.`location_region`, `p`.`avatar_initials`, `p`.`accent_color`, `p`.`linkedin_followers`, `p`.`linkedin_connections`, `p`.`fit_score`, `p`.`years_experience`, `p`.`status`, `p`.`partner_status`, `p`.`is_seed`, `p`.`added_date`, `a`.`label`, `a`.`slug`, `pb`.`summary`, `pb`.`outreach_hook` ;

-- --------------------------------------------------------

--
-- Structure for view `v_top_matches`
--
DROP TABLE IF EXISTS `v_top_matches`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_top_matches`  AS SELECT `an`.`id` AS `analysis_id`, `an`.`overall_score` AS `overall_score`, `an`.`archetype_label` AS `archetype_label`, `an`.`short_analysis` AS `short_analysis`, `an`.`created_at` AS `created_at`, `rp`.`extracted_name` AS `candidate_name`, `rp`.`extracted_role` AS `candidate_role`, `rp`.`extracted_company` AS `candidate_company`, `rp`.`source` AS `source`, `cp`.`full_name` AS `closest_persona`, `cp`.`accent_color` AS `persona_color` FROM ((`analyses` `an` join `raw_profiles` `rp` on((`rp`.`id` = `an`.`raw_profile_id`))) left join `personas` `cp` on((`cp`.`id` = `an`.`closest_persona_id`))) WHERE (`an`.`overall_score` >= 70) ORDER BY `an`.`overall_score` DESC, `an`.`created_at` DESC ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `activity_log`
--
ALTER TABLE `activity_log`
  ADD CONSTRAINT `fk_activity_log_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `analyses`
--
ALTER TABLE `analyses`
  ADD CONSTRAINT `fk_analyses_archetype` FOREIGN KEY (`archetype_id`) REFERENCES `archetypes` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_analyses_closest_persona` FOREIGN KEY (`closest_persona_id`) REFERENCES `personas` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_analyses_promoted_persona` FOREIGN KEY (`promoted_persona_id`) REFERENCES `personas` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_analyses_raw_profile` FOREIGN KEY (`raw_profile_id`) REFERENCES `raw_profiles` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_analyses_run_by` FOREIGN KEY (`run_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `analysis_approach_steps`
--
ALTER TABLE `analysis_approach_steps`
  ADD CONSTRAINT `fk_approach_steps_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `analyses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `analysis_persona_scores`
--
ALTER TABLE `analysis_persona_scores`
  ADD CONSTRAINT `analysis_persona_scores_ibfk_1` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `analysis_persona_scores_ibfk_2` FOREIGN KEY (`analysis_id`) REFERENCES `analyses` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

--
-- Constraints for table `analysis_red_flags`
--
ALTER TABLE `analysis_red_flags`
  ADD CONSTRAINT `fk_analysis_red_flags_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `analyses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `analysis_strengths`
--
ALTER TABLE `analysis_strengths`
  ADD CONSTRAINT `fk_analysis_strengths_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `analyses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `archetypes`
--
ALTER TABLE `archetypes`
  ADD CONSTRAINT `fk_archetypes_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `generated_briefs`
--
ALTER TABLE `generated_briefs`
  ADD CONSTRAINT `fk_generated_briefs_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `analyses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_generated_briefs_persona` FOREIGN KEY (`saved_persona_id`) REFERENCES `personas` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `generated_brief_gaps`
--
ALTER TABLE `generated_brief_gaps`
  ADD CONSTRAINT `fk_gb_gaps_brief` FOREIGN KEY (`brief_id`) REFERENCES `generated_briefs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `generated_brief_motivations`
--
ALTER TABLE `generated_brief_motivations`
  ADD CONSTRAINT `fk_gb_motivations_brief` FOREIGN KEY (`brief_id`) REFERENCES `generated_briefs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `generated_brief_skills`
--
ALTER TABLE `generated_brief_skills`
  ADD CONSTRAINT `fk_gb_skills_brief` FOREIGN KEY (`brief_id`) REFERENCES `generated_briefs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `generated_brief_values`
--
ALTER TABLE `generated_brief_values`
  ADD CONSTRAINT `fk_gb_values_brief` FOREIGN KEY (`brief_id`) REFERENCES `generated_briefs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `mutual_connections`
--
ALTER TABLE `mutual_connections`
  ADD CONSTRAINT `fk_mutual_connections_contact` FOREIGN KEY (`contact_id`) REFERENCES `outreach_contacts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mutual_connections_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `outreach_activities`
--
ALTER TABLE `outreach_activities`
  ADD CONSTRAINT `fk_outreach_activities_contact` FOREIGN KEY (`contact_id`) REFERENCES `outreach_contacts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_outreach_activities_user` FOREIGN KEY (`performed_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `outreach_contacts`
--
ALTER TABLE `outreach_contacts`
  ADD CONSTRAINT `fk_outreach_contacts_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `analyses` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_outreach_contacts_assigned` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_outreach_contacts_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_outreach_contacts_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `personas`
--
ALTER TABLE `personas`
  ADD CONSTRAINT `fk_personas_archetype` FOREIGN KEY (`archetype_id`) REFERENCES `archetypes` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_personas_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_personas_source_analysis` FOREIGN KEY (`source_analysis_id`) REFERENCES `analyses` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `persona_briefs`
--
ALTER TABLE `persona_briefs`
  ADD CONSTRAINT `fk_persona_briefs_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_certifications`
--
ALTER TABLE `persona_certifications`
  ADD CONSTRAINT `fk_persona_certs_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_education`
--
ALTER TABLE `persona_education`
  ADD CONSTRAINT `fk_persona_edu_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_experience`
--
ALTER TABLE `persona_experience`
  ADD CONSTRAINT `fk_persona_exp_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_gaps`
--
ALTER TABLE `persona_gaps`
  ADD CONSTRAINT `fk_persona_gaps_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_motivations`
--
ALTER TABLE `persona_motivations`
  ADD CONSTRAINT `fk_persona_motivations_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_skills`
--
ALTER TABLE `persona_skills`
  ADD CONSTRAINT `fk_persona_skills_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_tags`
--
ALTER TABLE `persona_tags`
  ADD CONSTRAINT `fk_persona_tags_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `persona_values`
--
ALTER TABLE `persona_values`
  ADD CONSTRAINT `fk_persona_values_persona` FOREIGN KEY (`persona_id`) REFERENCES `personas` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
