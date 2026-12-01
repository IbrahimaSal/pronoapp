export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Contract d'envoi d'email transactionnel (US-081)
 */
export interface MailSenderContract {
  send(message: MailMessage): Promise<void>;
}

export const MAIL_SENDER = Symbol('MAIL_SENDER');
