import { createBrowserRouter } from "react-router";
import { Top } from "./Top";
import { Dashboard } from "components/dashboard";
import { Login, LoggedInApp, AuthGate } from "components/account";
import { route as accountsRoute } from "components/accounts";
import { route as fundsRoute } from "components/funds";
import { route as weekRoute } from "components/week";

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
