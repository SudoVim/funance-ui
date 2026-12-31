import { endpoints } from "./endpoints";
import { current, currentPosition } from "./state";

export const actions = {
  accounts: {
    list: endpoints.accounts.list.actions,
    get: endpoints.accounts.get.actions,
    create: endpoints.accounts.create.actions,
    createPurchase: endpoints.accounts.createPurchase.actions,
    current: current.actions,
  },
  accountPurchases: {
    list: endpoints.accountPurchases.list.actions,
    get: endpoints.accountPurchases.get.actions,
    delete: endpoints.accountPurchases.delete.actions,
    reload: (accountId?: string) => ({
      type: "holdings.accountPurchases/reload",
      payload: accountId,
    }),
  },
  positions: {
    current: currentPosition.actions,
  },
  holdingAccountPositions: {
    resolve: endpoints.holdingAccountPositions.resolve.actions,
    actions: endpoints.holdingAccountPositions.actions.actions,
    sales: endpoints.holdingAccountPositions.sales.actions,
    generations: endpoints.holdingAccountPositions.generations.actions,
    availableLots: endpoints.holdingAccountPositions.availableLots.actions,
    loadLedger: (positionId: string) => ({
      type: "holdings.holdingAccountPositions/loadLedger",
      payload: positionId,
    }),
    clearLedger: () => ({
      type: "holdings.holdingAccountPositions/clearLedger",
    }),
  },
};
