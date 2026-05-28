import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { TagService } from './tag.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/tags')
export class TagController {
  constructor(private readonly tagService: TagService) {}

  /** 获取用户的标签列表 */
  @Get()
  @UseGuards(AuthGuard)
  async getTags(@CurrentUser() user: { id: string }) {
    const tags = await this.tagService.getUserTags(user.id);
    return tags.map((tag) => ({
      id: tag._id.toString(),
      name: tag.name,
      color: tag.color,
      icon: tag.icon,
      isDefault: tag.isDefault,
      useCount: tag.useCount,
    }));
  }

  /** 创建自定义标签 */
  @Post()
  @UseGuards(AuthGuard)
  async createTag(
    @CurrentUser() user: { id: string },
    @Body() body: { name: string; color?: string; icon?: string },
  ) {
    const tag = await this.tagService.createTag(user.id, body);
    return {
      id: tag._id.toString(),
      name: tag.name,
      color: tag.color,
      icon: tag.icon,
      isDefault: tag.isDefault,
    };
  }

  /** 删除自定义标签 */
  @Delete(':id')
  @UseGuards(AuthGuard)
  async deleteTag(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    await this.tagService.deleteTag(user.id, id);
    return { success: true };
  }
}
