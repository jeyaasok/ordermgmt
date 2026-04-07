/**
 * Shared Material Module Imports
 * Import this array in standalone component imports for consistent Material usage
 * 
 * Example:
 *   imports: [CommonModule, MATERIAL_IMPORTS, ReactiveFormsModule, ...]
 */

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';

export const MATERIAL_IMPORTS = [
  MatButtonModule,
  MatFormFieldModule,
  MatInputModule,
  MatProgressSpinnerModule,
  MatIconModule,
  MatCardModule,
  MatTooltipModule
];
