import { inject, Injectable } from "@angular/core";
import { map, Observable } from "rxjs";

import {
  KeyDefinition,
  StateProvider,
  VAULT_SETTINGS_DISK,
} from "@bitwarden/common/platform/state";

/** How the vault list's "All items" section is ordered. */
export const VaultPopupSort = Object.freeze({
  Name: "name",
  /** Most recently accessed first. */
  LastAccessed: "lastAccessed",
  /** Least recently accessed first. */
  LastAccessedOldest: "lastAccessedOldest",
} as const);
export type VaultPopupSort = (typeof VaultPopupSort)[keyof typeof VaultPopupSort];

/** The sorts offered to the user. The oldest-first order is reached by picking last accessed again. */
export type VaultPopupSortOption = Exclude<
  VaultPopupSort,
  typeof VaultPopupSort.LastAccessedOldest
>;

/** Whether `value` is a sort this version knows; a stored value may come from another version. */
export function isVaultPopupSort(value: unknown): value is VaultPopupSort {
  return Object.values<unknown>(VaultPopupSort).includes(value);
}

export const VAULT_POPUP_SORT_KEY = new KeyDefinition<VaultPopupSort>(
  VAULT_SETTINGS_DISK,
  "vaultPopupSort",
  { deserializer: (value) => value },
);

/** Remembers how the user sorts the vault list, across popup opens. */
@Injectable({
  providedIn: "root",
})
export class VaultPopupSortService {
  private readonly sortState = inject(StateProvider).getGlobal(VAULT_POPUP_SORT_KEY);

  /** The chosen sort. Name until the user picks another. */
  readonly sort$: Observable<VaultPopupSort> = this.sortState.state$.pipe(
    map((sort) => (isVaultPopupSort(sort) ? sort : VaultPopupSort.Name)),
  );

  /** Applies the picked option. Picking last accessed while it is newest first reverses it. */
  async pick(option: VaultPopupSortOption): Promise<void> {
    await this.sortState.update((current) =>
      option === VaultPopupSort.LastAccessed && current === VaultPopupSort.LastAccessed
        ? VaultPopupSort.LastAccessedOldest
        : option,
    );
  }
}
