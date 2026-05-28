import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const userId = request.headers['x-user-id'] as string;

    if (!userId) {
      throw new UnauthorizedException('请先登录');
    }

    // 在开发阶段，直接使用 header 中的 userId
    (request as any).user = {
      id: userId,
      openid: request.headers['x-openid'] as string || '',
    };

    return true;
  }
}
