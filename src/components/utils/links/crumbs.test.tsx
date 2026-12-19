import React from "react";
import { describe, expect, it } from "vitest";
import { shallow } from "test/shallow";
import { Link as RouterLink } from "react-router";

import { PageCrumbs } from "./crumbs";

describe("PageCrumbs", () => {
  it("links each ancestor in order", () => {
    const component = shallow(
      <PageCrumbs
        links={[
          { to: "/app", label: "Portfolios" },
          { to: "/app/accounts", label: "Accounts" },
        ]}
      />,
    );
    const links = component.find(RouterLink);
    expect(links).toHaveLength(2);
    expect(links.at(0).props().to).toEqual("/app");
    expect(links.at(0).text()).toEqual("Portfolios");
    expect(links.at(1).props().to).toEqual("/app/accounts");
    expect(links.at(1).text()).toEqual("Accounts");
  });
});
