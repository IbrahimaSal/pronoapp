import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AllSportsApiService } from './allsportsapi.service';

@Module({
  imports: [HttpModule],
  providers: [AllSportsApiService],
  exports: [AllSportsApiService],
})
export class AllSportsApiModule {}
