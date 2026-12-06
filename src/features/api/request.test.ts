import { describe, it } from "vitest";
import { rawRequest, promiseJson } from "./request";
import { testSaga } from "redux-saga-test-plan";

describe("request saga", () => {
  it("returns json on success", () => {
    const saga = rawRequest;
    const request = {
      path: "/some/api",
      method: "GET",
      body: undefined,
    };
    const data = { key: "val" };
    const response = { status: 200 };
    testSaga(saga, request)
      .next()
      .call(fetch, "http://localhost:8005/api/v1/some/api", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      })
      .next(response)
      .call(promiseJson, response)
      .next(data)
      .isDone();
  });
  it("returns json on failure", () => {
    const saga = rawRequest;
    const request = {
      path: "/some/api",
      method: "GET",
      body: undefined,
    };
    const data = { key: "val" };
    const response = { status: 409 };
    testSaga(saga, request)
      .next()
      .call(fetch, "http://localhost:8005/api/v1/some/api", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      })
      .next(response)
      .call(promiseJson, response)
      .next(data)
      .isDone();
  });
  it("sends form data without a json content type", () => {
    const formData = new FormData();
    const response = { status: 201 };
    const data = { id: "doc" };
    testSaga(rawRequest, {
      path: "/holding_account_documents/",
      method: "POST",
      formData,
    })
      .next()
      .call(fetch, "http://localhost:8005/api/v1/holding_account_documents/", {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        body: formData,
      })
      .next(response)
      .call(promiseJson, response)
      .next(data)
      .isDone();
  });
});
