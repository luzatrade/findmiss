-- Drop internal DM chat (conversations, messages, protected media)
DROP TABLE IF EXISTS "protected_media";
DROP TABLE IF EXISTS "messages";
DROP TABLE IF EXISTS "conversations";