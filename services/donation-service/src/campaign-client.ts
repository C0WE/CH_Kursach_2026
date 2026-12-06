import { Injectable } from '@nestjs/common';
import { fail } from './common';
@Injectable()
export class CampaignClient {
  async eligibility(
    id: string,
  ): Promise<{ id: string; status: string; currency: string; acceptsDonations: boolean }> {
    for (let attempt = 0; attempt < 2; attempt++) {
      let response: Response;
      try {
        response = await fetch(
          `${process.env.CAMPAIGN_SERVICE_URL}/internal/campaigns/${id}/eligibility`,
          {
            headers: { 'X-Service-Token': process.env.INTERNAL_SERVICE_TOKEN! },
            signal: AbortSignal.timeout(2000),
          },
        );
      } catch {
        if (!attempt) continue;
        fail(503, 'CAMPAIGN_UNAVAILABLE', 'Сервис акций временно недоступен');
      }
      if (response.status === 404) fail(404, 'CAMPAIGN_NOT_FOUND', 'Акция не найдена');
      if (!response.ok) {
        if (!attempt && response.status >= 500) continue;
        fail(503, 'CAMPAIGN_UNAVAILABLE', 'Не удалось проверить акцию');
      }
      try {
        const value = await response.json();
        if (
          value.id !== id ||
          typeof value.acceptsDonations !== 'boolean' ||
          typeof value.currency !== 'string' ||
          typeof value.status !== 'string'
        )
          throw new Error();
        return value;
      } catch {
        fail(503, 'INVALID_CAMPAIGN_RESPONSE', 'Некорректный ответ сервиса акций');
      }
    }
    fail(503, 'CAMPAIGN_UNAVAILABLE', 'Сервис акций временно недоступен');
  }
}
