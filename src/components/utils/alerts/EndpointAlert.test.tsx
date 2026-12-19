import React from "react";
import { shallow } from "test/shallow";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EndpointAlert } from "./EndpointAlert";
import { emptyEndpoint, loadingEndpoint } from "features/api/endpoint";
import { Snackbar, Alert } from "@mui/material";

function mockMatchMedia(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

const errorEndpoint = {
  isFilled: true as const,
  success: false as const,
  errorData: {
    non_field_errors: ["Error text."],
  },
};

describe("EndpointAlert tests", () => {
  beforeEach(() => {
    mockMatchMedia(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the component with empty endpoint", () => {
    const component = shallow(<EndpointAlert endpoint={emptyEndpoint} />);
    expect(component.find(Snackbar).props().open).toEqual(false);
  });
  it("renders the component with loading endpoint", () => {
    const component = shallow(<EndpointAlert endpoint={loadingEndpoint} />);
    expect(component.find(Snackbar).props().open).toEqual(false);
  });
  it("renders the component with unsuccessful endpoint with no error", () => {
    const component = shallow(
      <EndpointAlert
        endpoint={{
          isFilled: true,
          success: false,
          errorData: {
            non_field_errors: [],
          },
        }}
      />,
    );
    expect(component.find(Snackbar).props().open).toEqual(true);
    expect(component.find(Alert).props().severity).toEqual("error");
    expect(component.find(Alert).text()).toEqual("An error occurred.");
  });
  it("renders the component with unsuccessful endpoint with error", () => {
    const component = shallow(<EndpointAlert endpoint={errorEndpoint} />);
    expect(component.find(Snackbar).props().open).toEqual(true);
    expect(component.find(Alert).props().severity).toEqual("error");
    expect(component.find(Alert).text()).toEqual("Error text.");
  });
  it("does not render successful message when there is not showSuccess", () => {
    const component = shallow(
      <EndpointAlert
        endpoint={{
          isFilled: true,
          success: true,
        }}
      />,
    );
    expect(component.find(Snackbar).props().open).toEqual(false);
  });
  it("renders the component with successful endpoint with no message", () => {
    const component = shallow(
      <EndpointAlert
        endpoint={{
          isFilled: true,
          success: true,
        }}
        showSuccess
      />,
    );
    expect(component.find(Snackbar).props().open).toEqual(true);
    expect(component.find(Alert).props().severity).toEqual("success");
    expect(component.find(Alert).text()).toEqual("Success!");
  });
  it("renders the component with successful endpoint with message", () => {
    const component = shallow(
      <EndpointAlert
        endpoint={{
          isFilled: true,
          success: true,
        }}
        successMessage="Endpoint succeeded!"
      />,
    );
    expect(component.find(Snackbar).props().open).toEqual(true);
    expect(component.find(Alert).props().severity).toEqual("success");
    expect(component.find(Alert).text()).toEqual("Endpoint succeeded!");
  });
  it("anchors the snackbar at the top on desktop", () => {
    const component = shallow(<EndpointAlert endpoint={errorEndpoint} />);
    expect(component.find(Snackbar).props().anchorOrigin).toEqual({
      vertical: "top",
      horizontal: "center",
    });
    expect(component.find(Snackbar).props().sx).toEqual({
      top: {
        xs: "64px",
        sm: "64px",
      },
    });
    expect(component.find(Snackbar).props().autoHideDuration).toEqual(6000);
    expect(component.find(Snackbar).props().onClose).toEqual(
      expect.any(Function),
    );
    expect(component.find(Alert).props().onClose).toEqual(expect.any(Function));
  });
  it("anchors the snackbar at the bottom on mobile", () => {
    mockMatchMedia(true);
    const component = shallow(<EndpointAlert endpoint={errorEndpoint} />);
    expect(component.find(Snackbar).props().anchorOrigin).toEqual({
      vertical: "bottom",
      horizontal: "center",
    });
    expect(component.find(Snackbar).props().sx).toEqual({
      bottom: {
        xs: "calc(16px + env(safe-area-inset-bottom, 0px))",
        sm: "calc(24px + env(safe-area-inset-bottom, 0px))",
      },
    });
  });
  it("hides the toast after auto-hide or a close click", () => {
    const component = shallow(<EndpointAlert endpoint={errorEndpoint} />);
    const onClose = component.find(Snackbar).props().onClose as (
      event: unknown,
      reason?: string,
    ) => void;
    onClose(undefined, "timeout");
    expect(component.find(Snackbar).props().open).toEqual(false);

    const closeButtonAlert = shallow(
      <EndpointAlert endpoint={errorEndpoint} />,
    );
    const alertClose = closeButtonAlert.find(Alert).props()
      .onClose as () => void;
    alertClose();
    expect(closeButtonAlert.find(Snackbar).props().open).toEqual(false);
  });
  it("keeps the toast open on clickaway", () => {
    const component = shallow(<EndpointAlert endpoint={errorEndpoint} />);
    const onClose = component.find(Snackbar).props().onClose as (
      event: unknown,
      reason?: string,
    ) => void;
    onClose(undefined, "clickaway");
    expect(component.find(Snackbar).props().open).toEqual(true);
  });
  it("reopens the toast when the same endpoint gets a new response", () => {
    const component = shallow(<EndpointAlert endpoint={errorEndpoint} />);
    const onClose = component.find(Snackbar).props().onClose as (
      event: unknown,
      reason?: string,
    ) => void;
    onClose(undefined, "timeout");
    expect(component.find(Snackbar).props().open).toEqual(false);

    component.update(<EndpointAlert endpoint={loadingEndpoint} />);
    expect(component.find(Snackbar).props().open).toEqual(false);

    component.update(
      <EndpointAlert
        endpoint={{
          isFilled: true,
          success: false,
          errorData: {
            non_field_errors: ["Error text."],
          },
        }}
      />,
    );
    expect(component.find(Snackbar).props().open).toEqual(true);
    expect(component.find(Alert).text()).toEqual("Error text.");
  });
});
