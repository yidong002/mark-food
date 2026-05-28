import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { MarkService } from './mark.service';
import { CreateMarkDto, UpdateMarkDto, NearbyQueryDto, SearchPlaceDto } from './dto/mark.dto';
import { AuthGuard } from '../../common/guards/auth.guard';
import { OptionalAuthGuard } from '../../common/guards/optional-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/marks')
export class MarkController {
  constructor(private readonly markService: MarkService) {}

  /** 附近发现 */
  @Get('nearby')
  @UseGuards(OptionalAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async getNearby(@Query() query: NearbyQueryDto) {
    return this.markService.findNearby(query);
  }

  /** 获取标记详情 */
  @Get(':id')
  @UseGuards(OptionalAuthGuard)
  async getMarkDetail(@Param('id') id: string) {
    const mark = await this.markService.findById(id);
    if (!mark) {
      return null;
    }
    return mark;
  }

  /** 创建标记 */
  @Post()
  @UseGuards(AuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async createMark(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateMarkDto,
  ) {
    const mark = await this.markService.create(user.id, dto);
    return {
      id: mark._id.toString(),
      tagName: mark.tagName,
      location: mark.location,
      createdAt: mark.createdAt,
    };
  }

  /** 获取我的标记列表 */
  @Get('user/mine')
  @UseGuards(AuthGuard)
  async getMyMarks(
    @CurrentUser() user: { id: string },
    @Query('tagName') tagName?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.markService.findByUser(user.id, {
      tagName,
      keyword,
      page: page || 1,
      pageSize: pageSize || 20,
    });
  }

  /** 更新标记 */
  @Put(':id')
  @UseGuards(AuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateMark(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateMarkDto,
  ) {
    const mark = await this.markService.update(user.id, id, dto);
    if (!mark) {
      return { success: false, message: '标记不存在或无权操作' };
    }
    return {
      id: mark._id.toString(),
      tagName: mark.tagName,
      updatedAt: mark.updatedAt,
    };
  }

  /** 删除标记 */
  @Delete(':id')
  @UseGuards(AuthGuard)
  async deleteMark(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    const result = await this.markService.delete(user.id, id);
    return { success: result };
  }

  /** 搜索地点 */
  @Get('search/place')
  @UseGuards(OptionalAuthGuard)
  async searchPlace(@Query('keyword') keyword: string) {
    // 从标记中搜索匹配的地点
    const result = await this.markService.findByUser('', {
      keyword,
      pageSize: 10,
    });
    return result;
  }
}
