import { TestBed } from '@angular/core/testing';

import { DemandeConge } from './demande-conge';

describe('DemandeConge', () => {
  let service: DemandeConge;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DemandeConge);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
