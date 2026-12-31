import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { actions, selectors } from "features";
import { Outlet } from "react-router";

export type Props = {};

export const PositionWrapper: React.FC<Props> = ({}) => {
  const dispatch = useDispatch();
  const params = useParams();
  const { symbol } = params;

  if (!symbol) {
    throw new Error("PositionWrapper component requires a 'symbol' parameter");
  }

  const position = useSelector(selectors.holdings.positions.current);
  const account = useSelector(selectors.holdings.accounts.current);

  const resolveRequest = useMemo(
    () => ({
      holdingAccountId: account?.id ?? "",
      tickerSymbol: symbol,
      portfolioId: account?.portfolio ?? undefined,
    }),
    [account, symbol],
  );

  const resolveEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.resolve(resolveRequest),
  );
  const resolvedPositionId =
    resolveEndpoint.isFilled && resolveEndpoint.success
      ? resolveEndpoint.data.id
      : undefined;

  useEffect(() => {
    dispatch(actions.holdings.positions.current.setCurrentPosition({ symbol }));
    return () => {
      dispatch(
        actions.holdings.positions.current.setCurrentPosition(undefined),
      );
      dispatch(
        actions.holdings.holdingAccountPositions.resolve.clear(resolveRequest),
      );
      dispatch(actions.holdings.holdingAccountPositions.clearLedger());
    };
  }, [dispatch, resolveRequest, symbol]);

  useEffect(() => {
    if (!account) {
      return;
    }
    dispatch(
      actions.holdings.holdingAccountPositions.resolve.request(resolveRequest),
    );
  }, [account, dispatch, resolveRequest]);

  useEffect(() => {
    if (!resolvedPositionId) {
      return;
    }
    dispatch(
      actions.holdings.holdingAccountPositions.loadLedger(resolvedPositionId),
    );
  }, [dispatch, resolvedPositionId]);

  return <>{position ? <Outlet /> : null}</>;
};
