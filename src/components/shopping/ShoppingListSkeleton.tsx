import React from "react";
import { Box, Skeleton } from "@mui/material";
import { FigureRow } from "components/dashboard/FigureRow";
import { ScopeLayout } from "components/dashboard/scope";

function FigureSkeleton() {
  return (
    <Box
      sx={{
        flex: "1 1 150px",
        minWidth: 0,
        px: 1.5,
        py: 1,
        borderRadius: 2,
        border: 1,
        borderColor: "divider",
      }}
    >
      <Skeleton variant="text" width="42%" />
      <Skeleton variant="text" width="68%" height={28} />
    </Box>
  );
}

function RowSkeleton() {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        alignItems: { xs: "stretch", md: "center" },
        columnGap: 1.5,
        rowGap: 1,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Skeleton variant="rounded" width={44} height={44} />
      <Skeleton
        variant="text"
        height={28}
        sx={{ width: { xs: "72%", md: 180 } }}
      />
      <Skeleton
        variant="text"
        height={24}
        sx={{ width: { xs: "48%", md: 120 } }}
      />
      <Skeleton variant="text" width="88%" />
    </Box>
  );
}

export function ShoppingListSkeleton() {
  return (
    <ScopeLayout>
      <Box
        data-page-skeleton="shopping-list"
        role="status"
        aria-busy="true"
        aria-label="Loading shopping list"
        sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}
      >
        <Box sx={{ display: "flex", columnGap: 2, flexWrap: "wrap" }}>
          <Skeleton variant="text" width={88} />
          <Skeleton variant="text" width={88} />
        </Box>
        <Skeleton
          variant="text"
          height={40}
          sx={{ width: { xs: "72%", sm: 240 } }}
        />
        <Skeleton
          variant="text"
          height={32}
          sx={{ width: { xs: "48%", sm: 160 } }}
        />
        <FigureRow>
          <FigureSkeleton />
          <FigureSkeleton />
          <FigureSkeleton />
        </FigureRow>
        <Skeleton
          variant="rounded"
          height={44}
          sx={{ width: { xs: "100%", sm: 180 } }}
        />
        <Skeleton variant="text" width={160} height={32} />
        <RowSkeleton />
        <RowSkeleton />
        <Skeleton variant="text" width={120} height={32} />
        <RowSkeleton />
      </Box>
    </ScopeLayout>
  );
}
