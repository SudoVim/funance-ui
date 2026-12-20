import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { Typography } from "@mui/material";
import { actions, selectors } from "features";
import { PortfolioVersion } from "features/week/types";
import { pageResults } from "components/week/format";
import { portfolioVersionPath } from "./paths";
import { pickOpenVersion } from "./versionView";

const PAGE = { page: 1 };

export const VersionRedirect: React.FC = () => {
  const { portfolioId = "" } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId }),
  );

  useEffect(() => {
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolioId,
      }),
    );
  }, [dispatch, portfolioId]);

  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolioId,
  );
  const open = pickOpenVersion(versions);

  useEffect(() => {
    if (!versionsPage.isFilled || !versionsPage.success || !open) {
      return;
    }
    navigate(portfolioVersionPath(portfolioId, open.id), { replace: true });
  }, [navigate, open, portfolioId, versionsPage]);

  if (!versionsPage.isFilled) {
    return <Typography>Loading versions…</Typography>;
  }
  if (!versionsPage.success) {
    return <Typography>Could not load versions.</Typography>;
  }
  if (!open) {
    return <Typography>No versions yet.</Typography>;
  }
  return <Typography>Opening version…</Typography>;
};
