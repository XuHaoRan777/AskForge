import {
  Body,
  Controller,
  Delete,
  Get,
  Post, Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ResourcesService } from './resources.service';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { getUserMess, TCurrentUser } from '../utils/GetUserMessTool';
import { ResourcesRequest, DeleteResourcesRequest } from '@lowcode/share';

@Controller('resources')
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  /**
   * 上传单个资源
   * @param file Express.Multer.File
   * @param user 当前登录用户
   * @param body 上传资源类型 ResourcesRequest
   */
  @Post('upload')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @getUserMess() user: TCurrentUser,
    @Body() body: ResourcesRequest,
  ) {
    return this.resourcesService.uploadSingle(file, user.id, body.type);
  }

  /**
   * 删除单个资源
   * @param param 资源id
   * @param user 当前登录用户
   */
  @Delete('delete')
  @UseGuards(AuthGuard('jwt'))
  async delete(
    @Query() param: DeleteResourcesRequest,
    @getUserMess() user: TCurrentUser,
  ) {
    return this.resourcesService.deleteSingle(param.id, user.id);
  }

  /**
   * 获取用户资源
   * @param body 资源类型
   * @param user 当前登录用户
   */
  @Get()
  @UseGuards(AuthGuard('jwt'))
  async get(
    @Query() body: ResourcesRequest,
    @getUserMess() user: TCurrentUser,
  ) {
    return this.resourcesService.findUserResources(user.id, body.type);
  }
}
