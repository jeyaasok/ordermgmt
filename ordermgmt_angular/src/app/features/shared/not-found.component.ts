import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="nf">
      <h2>Page not found</h2>
      <a routerLink="/admin/dashboard">Go to dashboard</a>
    </section>
  `,
  styles: `
    .nf { padding: 2rem; }
    a { color: #18409a; }
  `
})
export class NotFoundComponent {}
