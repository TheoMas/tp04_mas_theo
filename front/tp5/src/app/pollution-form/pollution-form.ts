import { Component, OnInit, inject, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { CreatePollution, UpdatePollution, GetPollutionById } from '../../shared/actions/pollution-actions';
import { PollutionState } from '../../shared/states/pollution-state';
import { Pollution } from '../../shared/models/pollution';

@Component({
  selector: 'app-pollution-form',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './pollution-form.html',
  styleUrl: './pollution-form.css',
})
export class PollutionForm implements OnInit {
  pollutionForm!: FormGroup;
  isEditMode: boolean = false;
  pollutionId: number | null = null;
  submitError: string = '';
  private store = inject(Store);

  // Signaux pour observer l'état du store
  selectedPollution: Signal<Pollution | null> = this.store.selectSignal(PollutionState.selectedPollution);
  isLoading: Signal<boolean> = this.store.selectSignal(PollutionState.loading);
  error: Signal<string | null> = this.store.selectSignal(PollutionState.error);

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    // Initialiser le formulaire réactif
    this.initializeForm();

    // Vérifier si on est en mode édition
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.isEditMode = true;
        this.pollutionId = Number(id);
        this.loadPollutionData(this.pollutionId);
      }
    });
  }

  initializeForm() {
    this.pollutionForm = this.fb.group({
      titre: ['', [Validators.required, Validators.minLength(3)]],
      lieu: ['', [Validators.required]],
      date_observation: ['', [Validators.required]],
      type_pollution: ['', [Validators.required]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      latitude: ['', [Validators.required]],
      longitude: ['', [Validators.required]],
      photo_url: ['', [Validators.required]]
    });
  }

  loadPollutionData(id: number) {
    // Dispatcher l'action pour charger la pollution si elle n'est pas déjà dans le store
    if (!this.selectedPollution() || this.selectedPollution()?.id !== id) {
      this.store.dispatch(new GetPollutionById(id)).subscribe(() => {
        this.fillForm();
      });
    } else {
      this.fillForm();
    }
  }

  fillForm() {
    const pollution = this.selectedPollution();
    if (pollution) {
      // Remplir le formulaire avec les données existantes
      this.pollutionForm.patchValue({
        titre: pollution.titre,
        lieu: pollution.lieu,
        date_observation: pollution.date_observation,
        type_pollution: pollution.type_pollution,
        description: pollution.description,
        latitude: pollution.latitude,
        longitude: pollution.longitude,
        photo_url: pollution.photo_url
      });
    }
  }

  onSubmit() {
    if (this.pollutionForm.valid) {
      this.submitError = '';

      if (this.isEditMode && this.pollutionId) {
        // Mode édition - mettre à jour
        const pollutionData: Pollution = {
          id: this.pollutionId,
          ...this.pollutionForm.value
        };
        
        this.store.dispatch(new UpdatePollution(this.pollutionId, pollutionData)).subscribe({
          next: () => {
            if (!this.error()) {
              alert('Pollution modifiée avec succès!');
              this.router.navigate(['/accueil']);
            } else {
              this.submitError = this.error() || 'Erreur lors de la modification';
            }
          },
          error: (error) => {
            console.error('Erreur lors de la mise à jour:', error);
            this.submitError = 'Erreur lors de la modification de la pollution';
          }
        });
      } else {
        // Mode création - créer une nouvelle pollution (sans id)
        const pollutionData = this.pollutionForm.value;
        
        this.store.dispatch(new CreatePollution(pollutionData)).subscribe({
          next: () => {
            if (!this.error()) {
              alert('Pollution créée avec succès!');
              this.router.navigate(['/accueil']);
            } else {
              this.submitError = this.error() || 'Erreur lors de la création';
            }
          },
          error: (error) => {
            console.error('Erreur lors de la création:', error);
            this.submitError = 'Erreur lors de la création de la pollution';
          }
        });
      }
    } else {
      // Marquer tous les champs comme touchés pour afficher les erreurs
      Object.keys(this.pollutionForm.controls).forEach(key => {
        this.pollutionForm.get(key)?.markAsTouched();
      });
    }
  }

  onCancel() {
    this.router.navigate(['/accueil']);
  }

  // Getters pour faciliter l'accès aux contrôles dans le template
  get titre() { return this.pollutionForm.get('titre'); }
  get lieu() { return this.pollutionForm.get('lieu'); }
  get date_observation() { return this.pollutionForm.get('date_observation'); }
  get type_pollution() { return this.pollutionForm.get('type_pollution'); }
  get description() { return this.pollutionForm.get('description'); }
  get latitude() { return this.pollutionForm.get('latitude'); }
  get longitude() { return this.pollutionForm.get('longitude'); }
  get photo_url() { return this.pollutionForm.get('photo_url'); }
}
