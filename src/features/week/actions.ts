import { endpoints } from "./endpoints";

export const actions = {
  portfolios: {
    list: endpoints.portfolios.list.actions,
  },
  cash: {
    list: endpoints.cash.list.actions,
  },
  documents: {
    list: endpoints.documents.list.actions,
  },
  positions: {
    list: endpoints.positions.list.actions,
  },
  versions: {
    list: endpoints.versions.list.actions,
    retrieve: endpoints.versions.retrieve.actions,
  },
  weeks: {
    list: endpoints.weeks.list.actions,
  },
  fundVersions: {
    list: endpoints.fundVersions.list.actions,
    retrieve: endpoints.fundVersions.retrieve.actions,
  },
  allocationHistory: {
    list: endpoints.allocationHistory.list.actions,
  },
  tickerCandles: endpoints.tickerCandles.actions,
  interest: endpoints.interest.actions,
  fundActivity: endpoints.fundActivity.actions,
  tickerInterest: endpoints.tickerInterest.actions,
  tickerActivity: endpoints.tickerActivity.actions,
  tickerBrokerageHeld: endpoints.tickerBrokerageHeld.actions,
  versionActivity: endpoints.versionActivity.actions,
  recentActivity: endpoints.recentActivity.actions,
  shoppingList: endpoints.shoppingList.actions,
  shoppingListCheck: endpoints.shoppingListCheck.actions,
  drift: endpoints.drift.actions,
  fundTemplates: {
    list: endpoints.fundTemplates.list.actions,
  },
  fundHoldingsSnapshots: {
    retrieve: endpoints.fundHoldingsSnapshots.retrieve.actions,
  },
  parsePositions: endpoints.actions.parsePositions.actions,
  updateAccountTickers: endpoints.actions.updateAccountTickers.actions,
  updatePortfolioTickers: endpoints.actions.updatePortfolioTickers.actions,
  syncPerformance: endpoints.actions.syncPerformance.actions,
  createNewVersions: endpoints.actions.createNewVersions.actions,
  commitPortfolioVersion: endpoints.actions.commitPortfolioVersion.actions,
  uploadDocument: endpoints.actions.uploadDocument.actions,
  updateDocument: endpoints.actions.updateDocument.actions,
  updateCash: endpoints.actions.updateCash.actions,
  updateAllocation: endpoints.actions.updateAllocation.actions,
  deleteAllocation: endpoints.actions.deleteAllocation.actions,
  updateFundVersion: endpoints.actions.updateFundVersion.actions,
  applyShareAction: endpoints.actions.applyShareAction.actions,
  applyVersionActions: endpoints.actions.applyVersionActions.actions,
  allocateFromPositions: endpoints.actions.allocateFromPositions.actions,
  createFundTemplate: endpoints.actions.createFundTemplate.actions,
  createFundHoldingsSnapshot:
    endpoints.actions.createFundHoldingsSnapshot.actions,
  syncTemplateTargets: endpoints.actions.syncTemplateTargets.actions,
  advanceTemplateDca: endpoints.actions.advanceTemplateDca.actions,
};
