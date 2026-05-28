import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('login')
  async login(@Body() body: { code: string; nickname?: string; avatarUrl?: string }) {
    // 开发阶段：使用 code 作为 openid 直接查找或创建
    let user = await this.userService.findByOpenid(body.code);
    if (!user) {
      user = await this.userService.create(body.code, {
        nickname: body.nickname,
        avatarUrl: body.avatarUrl,
      });
    }
    return {
      userId: user._id.toString(),
      openid: user.openid,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
    };
  }

  @Get('profile')
  @UseGuards(AuthGuard)
  async getProfile(@CurrentUser() currentUser: { id: string }) {
    const user = await this.userService.findById(currentUser.id);
    if (!user) {
      return null;
    }
    return {
      userId: user._id.toString(),
      openid: user.openid,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      markCount: user.markCount,
    };
  }

  @Put('profile')
  @UseGuards(AuthGuard)
  async updateProfile(
    @CurrentUser() currentUser: { id: string },
    @Body() body: { nickname?: string; avatarUrl?: string },
  ) {
    const user = await this.userService.update(currentUser.id, body);
    if (!user) {
      return null;
    }
    return {
      userId: user._id.toString(),
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
    };
  }
}
