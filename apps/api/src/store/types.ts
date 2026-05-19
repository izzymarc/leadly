import type {
  Business,
  ChatImport,
  Invoice,
  Lead,
  Message,
  Payment,
  User,
} from "@leadly/shared";

export interface DbSchema {
  users: Array<User & { passwordHash: string }>;
  businesses: Business[];
  leads: Lead[];
  messages: Message[];
  invoices: Invoice[];
  payments: Payment[];
  chatImports: ChatImport[];
}

export const EMPTY_DB: DbSchema = {
  users: [],
  businesses: [],
  leads: [],
  messages: [],
  invoices: [],
  payments: [],
  chatImports: [],
};
