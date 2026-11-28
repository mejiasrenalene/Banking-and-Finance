import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SmsGatewayService {
  private readonly logger = new Logger('SmsNotificationService');

  send(phoneNumber: string, message: string) {
    this.logger.log(`SMS sent to ${phoneNumber}: ${message}`);
    return { delivered: true, sentAt: new Date().toISOString() };
  }
}
