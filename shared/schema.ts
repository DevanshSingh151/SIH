import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  walletAddress: text("wallet_address").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const evidence = pgTable("evidence", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  fileHash: text("file_hash").notNull(),
  ipfsHash: text("ipfs_hash").notNull(),
  txHash: text("tx_hash").notNull(),
  blockNumber: integer("block_number"),
  encrypted: boolean("encrypted").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const accessPermissions = pgTable("access_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  evidenceId: varchar("evidence_id").notNull().references(() => evidence.id),
  requesterAddress: text("requester_address").notNull(),
  granted: boolean("granted").default(false),
  purpose: text("purpose"),
  requestedAt: timestamp("requested_at").defaultNow(),
  respondedAt: timestamp("responded_at"),
  expiresAt: timestamp("expires_at"),
});

export const blockchainRecords = pgTable("blockchain_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  txHash: text("tx_hash").notNull().unique(),
  blockNumber: integer("block_number").notNull(),
  eventType: text("event_type").notNull(), // 'evidence_stored', 'permission_granted', etc.
  data: jsonb("data"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  walletAddress: true,
});

export const insertEvidenceSchema = createInsertSchema(evidence).pick({
  title: true,
  description: true,
  category: true,
  fileHash: true,
  ipfsHash: true,
  encrypted: true,
});

export const insertAccessPermissionSchema = createInsertSchema(accessPermissions).pick({
  evidenceId: true,
  requesterAddress: true,
  purpose: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Evidence = typeof evidence.$inferSelect;
export type InsertEvidence = z.infer<typeof insertEvidenceSchema>;
export type AccessPermission = typeof accessPermissions.$inferSelect;
export type InsertAccessPermission = z.infer<typeof insertAccessPermissionSchema>;
export type BlockchainRecord = typeof blockchainRecords.$inferSelect;

export const EvidenceCategory = z.enum([
  "text_messages",
  "screenshots", 
  "voice_recordings",
  "video_evidence",
  "email_communications",
  "social_media_posts",
  "other_digital_evidence"
]);

export const FileUploadSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  category: EvidenceCategory,
  files: z.array(z.instanceof(File)).min(1, "At least one file is required"),
  encrypted: z.boolean().default(true),
  requirePermission: z.boolean().default(true),
});

export type FileUpload = z.infer<typeof FileUploadSchema>;
