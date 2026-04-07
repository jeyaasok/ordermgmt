import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { MATERIAL_IMPORTS } from '../../shared/material.imports';

@Component({
  selector: 'app-login-page',
  imports: [CommonModule, ReactiveFormsModule, MATERIAL_IMPORTS, FlexLayoutModule],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss'
})
export class LoginPageComponent {
  loading = false;
  errorMessage = '';

  readonly form = new FormGroup({
    email: new FormControl('admin@example.com', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('password', { nonNullable: true, validators: [Validators.required] })
  });

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  submit(): void {
    if (this.form.invalid || this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.loading = false;
        if (response.success) {
          this.router.navigateByUrl('/admin/dashboard');
          return;
        }

        this.errorMessage = response.message ?? 'Unable to login.';
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Login request failed. Please check API and CORS setup.';
      }
    });
  }
}
