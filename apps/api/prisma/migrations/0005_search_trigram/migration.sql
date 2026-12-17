-- Product search (D-2.08) uses trigram similarity (strict_word_similarity) to catch typos.
-- pg_trgm ships with PostgreSQL and is a trusted extension, so the database owner can enable it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
