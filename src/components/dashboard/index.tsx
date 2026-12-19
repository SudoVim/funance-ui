import React, { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { actions, selectors } from "features";
import { useNavigate } from "react-router";
import { Box, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";
import { Portfolio } from "features/week/types";
import { pageResults } from "components/week/format";
import { tapTargetSx } from "components/utils/tapTarget";
import { PortfolioCard } from "./PortfolioCard";

const PAGE = { page: 1 };

export type Props = {};

export const Dashboard: React.FC<Props> = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const hasAuth = useSelector(selectors.api.hasAuth);
  const accountEndpoint = useSelector(selectors.account.account);
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));

  useEffect(() => {
    if (!hasAuth) {
      navigate("/login");
      return;
    }
  }, [hasAuth, navigate]);

  useEffect(() => {
    dispatch(actions.account.requireAccount());
  }, [dispatch]);

  useEffect(() => {
    if (!hasAuth) {
      return;
    }
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
  }, [dispatch, hasAuth]);

  if (!accountEndpoint.isFilled) {
    return null;
  }

  const portfolios = pageResults<Portfolio>(portfoliosPage);

  return (
    <Box
      sx={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        rowGap: 3,
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          columnGap: 2,
          rowGap: 1,
          flexWrap: "wrap",
        }}
      >
        <Typography variant="h5">Portfolios</Typography>
        <Box sx={{ display: "flex", columnGap: 2, alignItems: "center" }}>
          <Box component={RouterLink} to="/app/accounts" sx={tapTargetSx}>
            Accounts
          </Box>
          <Box component={RouterLink} to="/app/funds" sx={tapTargetSx}>
            Funds
          </Box>
          <Box component={RouterLink} to="/app/week/accounts" sx={tapTargetSx}>
            This week
          </Box>
        </Box>
      </Box>
      {!portfoliosPage.isFilled ? (
        <Typography>Loading portfolios…</Typography>
      ) : !portfoliosPage.success ? (
        <Typography>Could not load portfolios.</Typography>
      ) : portfolios.length === 0 ? (
        <Typography>No portfolios yet.</Typography>
      ) : (
        portfolios.map((portfolio) => (
          <PortfolioCard key={portfolio.id} portfolio={portfolio} />
        ))
      )}
    </Box>
  );
};
