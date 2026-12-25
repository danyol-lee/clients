import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";

import { StateProvider } from "@bitwarden/common/platform/state";
import { FakeStateProvider, mockAccountServiceWith } from "@bitwarden/common/spec";
import { UserId } from "@bitwarden/common/types/guid";

import {
  VAULT_POPUP_SORT_KEY,
  VaultPopupSort,
  VaultPopupSortService,
} from "./vault-popup-sort.service";

describe("VaultPopupSortService", () => {
  let service: VaultPopupSortService;
  let stateProvider: FakeStateProvider;

  beforeEach(() => {
    stateProvider = new FakeStateProvider(mockAccountServiceWith("user-1" as UserId));
    TestBed.configureTestingModule({
      providers: [VaultPopupSortService, { provide: StateProvider, useValue: stateProvider }],
    });
    service = TestBed.inject(VaultPopupSortService);
  });

  it("sorts by name until the user picks another sort", async () => {
    expect(await firstValueFrom(service.sort$)).toBe(VaultPopupSort.Name);
  });

  it("saves the chosen sort", async () => {
    await service.pick(VaultPopupSort.LastAccessed);

    expect(await firstValueFrom(service.sort$)).toBe(VaultPopupSort.LastAccessed);
    expect(await firstValueFrom(stateProvider.getGlobal(VAULT_POPUP_SORT_KEY).state$)).toBe(
      VaultPopupSort.LastAccessed,
    );
  });

  it("flips between newest and oldest first each time last accessed is picked", async () => {
    const picked: VaultPopupSort[] = [];
    for (let i = 0; i < 3; i++) {
      await service.pick(VaultPopupSort.LastAccessed);
      picked.push(await firstValueFrom(service.sort$));
    }

    expect(picked).toEqual([
      VaultPopupSort.LastAccessed,
      VaultPopupSort.LastAccessedOldest,
      VaultPopupSort.LastAccessed,
    ]);
  });

  it("starts at newest first again after sorting by name", async () => {
    await service.pick(VaultPopupSort.LastAccessed);
    await service.pick(VaultPopupSort.LastAccessed);
    await service.pick(VaultPopupSort.Name);
    expect(await firstValueFrom(service.sort$)).toBe(VaultPopupSort.Name);

    await service.pick(VaultPopupSort.LastAccessed);

    expect(await firstValueFrom(service.sort$)).toBe(VaultPopupSort.LastAccessed);
  });

  it("falls back to name for a stored value it does not know", async () => {
    stateProvider.global.getFake(VAULT_POPUP_SORT_KEY).stateSubject.next("size" as VaultPopupSort);

    expect(await firstValueFrom(service.sort$)).toBe(VaultPopupSort.Name);
  });
});
