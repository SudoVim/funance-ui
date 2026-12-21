import { createBrowserRouter } from "react-router";
import { Top } from "./Top";
import { Dashboard } from "components/dashboard";
import { FundPage } from "components/dashboard/FundPage";
import { TickerPage } from "components/dashboard/TickerPage";
import { Login, LoggedInApp, AuthGate } from "components/account";
import { route as accountsRoute } from "components/accounts";
import { route as fundsRoute } from "components/funds";
import { route as weekRoute } from "components/week";
import {
  ConfidencePage,
  FundVersionPage,
  VersionPage,
  VersionRedirect,
} from "components/version";
import { ShoppingListPage } from "components/shopping";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Top />,
    children: [
      {
        index: true,
        element: <AuthGate redirectHasAuth="/app" />,
      },
      {
        path: "app",
        element: (
          <AuthGate>
            <LoggedInApp />
          </AuthGate>
        ),
        children: [
          {
            index: true,
            element: <Dashboard />,
          },
          {
            path: "portfolios/:portfolioId/shopping-list",
            element: <ShoppingListPage />,
          },
          {
            path: "portfolios/:portfolioId/versions",
            element: <VersionRedirect />,
          },
          {
            path: "portfolios/:portfolioId/versions/:versionId",
            element: <VersionPage />,
          },
          {
            path: "portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId",
            element: <FundVersionPage />,
          },
          {
            path: "portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId/tickers/:symbol",
            element: <ConfidencePage />,
          },
          {
            path: "portfolios/:portfolioId/funds/:fundId",
            element: <FundPage />,
          },
          {
            path: "portfolios/:portfolioId/funds/:fundId/tickers/:symbol",
            element: <TickerPage />,
          },
          accountsRoute,
          fundsRoute,
          weekRoute,
        ],
      },
      {
        path: "login",
        element: <Login />,
      },
    ],
  },
]);
