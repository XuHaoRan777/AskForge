import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { LowCodeService } from './low-code.service';
import { CollectionRange, PostQuestionDataRequest, QuestionnaireContent } from '@lowcode/share';
import type { QuestionnaireAiDraftRequest } from '@lowcode/share';
import { getUserMess, TCurrentUser } from '../utils/GetUserMessTool';
import { AuthGuard } from '@nestjs/passport';

@Controller('low_code')
export class LowCodeController {
  constructor(private readonly lowCodeService: LowCodeService) {}

  @Post('questionnaires') @UseGuards(AuthGuard('jwt'))
  create(@getUserMess() user: TCurrentUser) { return this.lowCodeService.create(user); }

  @Get('questionnaires') @UseGuards(AuthGuard('jwt'))
  list(@getUserMess() user: TCurrentUser) { return this.lowCodeService.list(user); }

  @Get('questionnaires/:id') @UseGuards(AuthGuard('jwt'))
  detail(@Param('id', ParseIntPipe) id: number, @getUserMess() user: TCurrentUser) { return this.lowCodeService.detail(id, user); }

  @Put('questionnaires/:id/draft') @UseGuards(AuthGuard('jwt'))
  saveDraft(@Param('id', ParseIntPipe) id: number, @Body() body: QuestionnaireContent, @getUserMess() user: TCurrentUser) {
    return this.lowCodeService.saveDraft(id, body, user);
  }

  @Get('questionnaires/:id/edit-check') @UseGuards(AuthGuard('jwt'))
  editCheck(@Param('id', ParseIntPipe) id: number, @getUserMess() user: TCurrentUser) { return this.lowCodeService.editCheck(id, user); }

  @Get('questionnaires/:id/statistics') @UseGuards(AuthGuard('jwt'))
  statistics(@Param('id', ParseIntPipe) id: number, @getUserMess() user: TCurrentUser) { return this.lowCodeService.statistics(id, user); }

  @Post('questionnaires/:id/copy') @UseGuards(AuthGuard('jwt'))
  copy(@Param('id', ParseIntPipe) id: number, @Body() body: { content?: QuestionnaireContent }, @getUserMess() user: TCurrentUser) {
    return this.lowCodeService.copy(id, user, body?.content);
  }

  @Put('questionnaires/:id/name') @UseGuards(AuthGuard('jwt'))
  rename(@Param('id', ParseIntPipe) id: number, @Body() body: { page_name: string }, @getUserMess() user: TCurrentUser) {
    return this.lowCodeService.rename(id, body?.page_name, user);
  }

  @Put('questionnaires/:id/range') @UseGuards(AuthGuard('jwt'))
  range(@Param('id', ParseIntPipe) id: number, @Body() body: CollectionRange, @getUserMess() user: TCurrentUser) {
    return this.lowCodeService.updateRange(id, body, user);
  }

  @Put('questionnaires/:id/collection') @UseGuards(AuthGuard('jwt'))
  collection(@Param('id', ParseIntPipe) id: number, @Body() body: { stopped: boolean }, @getUserMess() user: TCurrentUser) {
    return this.lowCodeService.setStopped(id, body?.stopped, user);
  }

  @Delete('questionnaires/:id') @UseGuards(AuthGuard('jwt'))
  remove(@Param('id', ParseIntPipe) id: number, @getUserMess() user: TCurrentUser) { return this.lowCodeService.remove(id, user); }

  @Post('questionnaires/:id/publish') @UseGuards(AuthGuard('jwt'))
  publish(@Param('id', ParseIntPipe) id: number, @getUserMess() user: TCurrentUser) { return this.lowCodeService.publish(id, user); }

  @Post('questionnaires/:id/ai-draft') @UseGuards(AuthGuard('jwt'))
  generateAiDraft(@Param('id', ParseIntPipe) id: number, @Body() body: QuestionnaireAiDraftRequest, @getUserMess() user: TCurrentUser) {
    return this.lowCodeService.generateAiDraft(id, body, user);
  }

  @Get('release')
  getReleaseData(@Query('id', ParseIntPipe) id: number) { return this.lowCodeService.getPublic(id); }

  @Get('is_question_data_posted')
  isQuestionDataPosted(@Query('page_id', ParseIntPipe) id: number, @Query('visitorId') visitorId?: string) {
    return this.lowCodeService.isQuestionDataPosted(visitorId, id);
  }

  @Post('question_data')
  postQuestionData(@Body() body: PostQuestionDataRequest) {
    return this.lowCodeService.postQuestionData(body);
  }
}
