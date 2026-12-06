import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
export abstract class PaymentProvider {
  abstract reference(): string;
}
@Injectable()
export class DemoPaymentAdapter extends PaymentProvider {
  reference() {
    return `demo_${randomUUID()}`;
  }
}
