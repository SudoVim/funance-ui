import React, { useEffect } from "react";
import { vi, describe, beforeEach, it, expect } from "vitest";
import { useDispatch, useSelector } from "react-redux";
import { shallow } from "test/shallow";
import { TextField } from "@mui/material";
import { Submit } from "components/utils/forms";
import { useNavigate } from "react-router";

import { Login } from "./Login";

vi.mock("react", async (importOriginal) => {
  const original = await importOriginal();

  return {
    ...original,
    useEffect: vi.fn(),
  };
});

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

vi.mock("react-router", async (importOriginal) => {
  const original = await importOriginal();

  return {
    ...original,
    useNavigate: vi.fn(),
  };
});

function mockSelector({ loginState, hasAuth }) {
  const values = [loginState ?? { isEmpty: true }, hasAuth ?? false];
  let iteration = -1;
  useSelector.mockImplementation(() => {
    iteration = (iteration + 1) % values.length;
    return values[iteration];
  });
}

describe("Login tests", () => {
  let dispatch = null;
  let navigate = null;
  beforeEach(() => {
    dispatch = vi.fn();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    navigate = vi.fn();
    useNavigate.mockReset();
    useNavigate.mockReturnValue(navigate);
  });
  it("makes username and password full width on xs", () => {
    mockSelector({});
    const component = shallow(<Login />);
    const fields = component.find(TextField);
    expect(fields).toHaveLength(2);
    expect(fields.at(0).props().sx).toEqual({
      width: { xs: "100%", sm: "auto" },
    });
    expect(fields.at(1).props().sx).toEqual({
      width: { xs: "100%", sm: "auto" },
    });
    expect(component.find("Typography").props().variant).toEqual("h3");
  });
  it("walks through form submission", () => {
    mockSelector({});
    const component = shallow(<Login />);
    expect(component.find(Submit).props()).toHaveProperty("disabled", true);

    component
      .find(TextField)
      .at(0)
      .props()
      .onChange({ target: { value: "michael" } });
    component
      .find(TextField)
      .at(1)
      .props()
      .onChange({ target: { value: "secret" } });
    expect(component.find(Submit).props()).toHaveProperty("disabled", false);

    const preventDefault = vi.fn();
    component.find("form").props().onSubmit({ preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenLastCalledWith({
      type: "account.login/request",
      payload: {
        username: "michael",
        password: "secret",
      },
    });
  });
});
