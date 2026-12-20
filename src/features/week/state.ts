import { combineReducers } from "redux";
import { endpoints } from "./endpoints";

export const state = combineReducers({
  portfolios: endpoints.portfolios.list.reducer,
  cash: endpoints.cash.list.reducer,
  documents: endpoints.documents.list.reducer,
  positions: endpoints.positions.list.reducer,
  versions: endpoints.versions.list.reducer,
  version: endpoints.versions.retrieve.reducer,
  weeks: endpoints.weeks.list.reducer,
  fundVersions: endpoints.fundVersions.list.reducer,
  fundVersion: endpoints.fundVersions.retrieve.reducer,
  allocationHistory: endpoints.allocationHistory.list.reducer,
  tickerCandles: endpoints.tickerCandles.reducer,
  interest: endpoints.interest.reducer,
  fundActivity: endpoints.fundActivity.reducer,
  tickerInterest: endpoints.tickerInterest.reducer,
  tickerActivity: endpoints.tickerActivity.reducer,
  actions: combineReducers({
    parsePositions: endpoints.actions.parsePositions.reducer,
    updateAccountTickers: endpoints.actions.updateAccountTickers.reducer,
    updatePortfolioTickers: endpoints.actions.updatePortfolioTickers.reducer,
    syncPerformance: endpoints.actions.syncPerformance.reducer,
    createNewVersions: endpoints.actions.createNewVersions.reducer,
    uploadDocument: endpoints.actions.uploadDocument.reducer,
    updateDocument: endpoints.actions.updateDocument.reducer,
    updateCash: endpoints.actions.updateCash.reducer,
    updateAllocation: endpoints.actions.updateAllocation.reducer,
    updateFundVersion: endpoints.actions.updateFundVersion.reducer,
    applyShareAction: endpoints.actions.applyShareAction.reducer,
    applyVersionActions: endpoints.actions.applyVersionActions.reducer,
  }),
});
