import { Module } from '@nestjs/common';
import { LowCodeService } from './low-code.service';
import { LowCodeController } from './low-code.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Component, ComponentData, Page } from './entities/low-code.eneity';
import { QuestionnaireAiDraftService } from './questionnaire-ai-draft';

@Module({
  imports: [TypeOrmModule.forFeature([Page, Component, ComponentData])],
  controllers: [LowCodeController],
  providers: [LowCodeService, QuestionnaireAiDraftService],
})
export class LowCodeModule {}
