import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../services/notification.service';

function canAccessRoute(route: ActivatedRouteSnapshot): true | ReturnType<Router['createUrlTree']> {
  const authService = inject(AuthService);
  const router = inject(Router);
  const notification = inject(NotificationService);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const requiredCapability = route.data?.['requiredCapability'] as string | undefined;
  if (requiredCapability) {
    if (authService.hasCapability(requiredCapability)) {
      return true;
    }

    notification.showError('You do not have permission to access this page.');
    return router.createUrlTree(['/admin/dashboard']);
  }

  const required = (route.data?.['requiredPermissions'] as string[] | undefined) ?? [];
  if (required.length === 0) {
    return true;
  }

  const allowed = required.some((permission) => authService.hasPermission(permission));
  if (allowed) {
    return true;
  }

  notification.showError('You do not have permission to access this page.');
  return router.createUrlTree(['/admin/dashboard']);
}

export const permissionGuard: CanActivateFn = (route) => canAccessRoute(route);

export const permissionChildGuard: CanActivateChildFn = (childRoute) => canAccessRoute(childRoute);
