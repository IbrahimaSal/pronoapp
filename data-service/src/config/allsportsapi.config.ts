import { registerAs } from '@nestjs/config';

export default registerAs('allsports', () => ({
  footballKey: process.env.ALLSPORTS_FOOTBALL_KEY ?? '',
  basketTennisKey: process.env.ALLSPORTS_KEY ?? '',
  baseUrl: 'https://apiv2.allsportsapi.com',
}));
