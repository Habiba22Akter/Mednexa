import { getDatabase } from "../../config/db.ts";

export interface SupportTicket {
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "resolved";
  createdAt: Date;
}

export async function createSupportTicket(
  input: Omit<SupportTicket, "status" | "createdAt">,
) {
  const ticket: SupportTicket = {
    ...input,
    status: "new",
    createdAt: new Date(),
  };
  const result = await getDatabase().collection<SupportTicket>("support_tickets").insertOne(ticket);
  return { id: result.insertedId.toHexString(), ...ticket };
}
