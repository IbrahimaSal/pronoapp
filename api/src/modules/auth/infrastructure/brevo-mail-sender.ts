import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailMessage, MailSenderContract } from '../domain/contracts/mail-sender.contract';

const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';

/**
 * Envoi via l'API transactionnelle Brevo.
 * Config : BREVO_API_KEY, MAIL_FROM_EMAIL (expéditeur vérifié dans Brevo), MAIL_FROM_NAME (optionnel).
 */
@Injectable()
export class BrevoMailSender implements MailSenderContract {
  private readonly logger = new Logger(BrevoMailSender.name);

  constructor(private readonly config: ConfigService) {}

  async send({ to, subject, text }: MailMessage): Promise<void> {
    const apiKey = this.config.get<string>('BREVO_API_KEY');
    const fromEmail = this.config.get<string>('MAIL_FROM_EMAIL');
    if (!apiKey || !fromEmail) {
      throw new ServiceUnavailableException('Envoi d\'email non configuré');
    }

    const res = await fetch(BREVO_SEND_URL, {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: fromEmail, name: this.config.get<string>('MAIL_FROM_NAME', 'PronoApp') },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    });

    if (!res.ok) {
      // Body may describe the error; it never contains the code (only our request does).
      this.logger.error(`Brevo send failed: ${res.status} ${await res.text()}`);
      throw new ServiceUnavailableException('Envoi de l\'email impossible, réessayez');
    }
  }
}
