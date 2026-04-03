import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EspaceEmploye } from './espace-employe';

describe('EspaceEmploye', () => {
  let component: EspaceEmploye;
  let fixture: ComponentFixture<EspaceEmploye>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EspaceEmploye]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EspaceEmploye);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
