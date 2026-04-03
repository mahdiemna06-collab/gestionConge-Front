import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EspaceDRH } from './espace-drh';

describe('EspaceDRH', () => {
  let component: EspaceDRH;
  let fixture: ComponentFixture<EspaceDRH>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EspaceDRH]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EspaceDRH);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
