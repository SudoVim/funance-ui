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
      <Skeleton variant="text" width="54%" />
    </Box>
  );
}

function FigureSkeletons({ count }: { count: number }) {
  return (
    <FigureRow>
      {Array.from({ length: count }, (_, index) => (
        <FigureSkeleton key={index} />
      ))}
    </FigureRow>
  );
}

function RowSkeleton({ fields }: { fields: number }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        rowGap: 1,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          columnGap: 1.5,
          rowGap: 1,
          flexWrap: "wrap",
        }}
      >
        <Skeleton
          variant="text"
          height={28}
          sx={{ width: { xs: "58%", sm: 160 } }}
        />
        <Skeleton
          variant="rounded"
          height={32}
          sx={{ width: { xs: "100%", sm: 140 } }}
        />
      </Box>
      <FigureSkeletons count={fields} />
      <Skeleton
        variant="rounded"
        height={44}
        sx={{ width: { xs: "100%", sm: 128 } }}
      />
    </Box>
  );
}

function PageChrome({ crumbs }: { crumbs: number }) {
  return (
    <>
      <Box sx={{ display: "flex", columnGap: 2, flexWrap: "wrap" }}>
        {Array.from({ length: crumbs }, (_, index) => (
          <Skeleton key={index} variant="text" width={88} />
        ))}
      </Box>
      <Skeleton
        variant="text"
        height={40}
        sx={{ width: { xs: "72%", sm: 280 } }}
      />
      <Skeleton
        variant="text"
        height={32}
        sx={{ width: { xs: "48%", sm: 160 } }}
      />
    </>
  );
}

export function VersionPageSkeleton() {
  return (
    <ScopeLayout>
      <Box
        data-page-skeleton="version"
        role="status"
        aria-busy="true"
        aria-label="Loading version"
        sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}
      >
        <PageChrome crumbs={1} />
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            columnGap: 1,
          }}
        >
          <Skeleton
            variant="rounded"
            height={44}
            sx={{ width: { xs: "46%", sm: 108 } }}
          />
          <Skeleton
            variant="rounded"
            height={44}
            sx={{ width: { xs: "46%", sm: 108 } }}
          />
        </Box>
        <FigureSkeletons count={3} />
        <FigureSkeletons count={4} />
        <Skeleton variant="text" width={72} height={32} />
        <RowSkeleton fields={5} />
        <RowSkeleton fields={5} />
      </Box>
    </ScopeLayout>
  );
}

export function FundVersionPageSkeleton() {
  return (
    <ScopeLayout>
      <Box
        data-page-skeleton="fund-version"
        role="status"
        aria-busy="true"
        aria-label="Loading fund version"
        sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}
      >
        <PageChrome crumbs={2} />
        <Skeleton
          variant="rounded"
          height={28}
          sx={{ width: { xs: "64%", sm: 180 } }}
        />
        <FigureSkeletons count={5} />
        <Box
          sx={{
            display: "flex",
            columnGap: 1,
            rowGap: 1,
            flexWrap: "wrap",
          }}
        >
          <Skeleton
            variant="rounded"
            height={44}
            sx={{ width: { xs: "100%", sm: 168 } }}
          />
          <Skeleton
            variant="rounded"
            height={44}
            sx={{ width: { xs: "100%", sm: 196 } }}
          />
        </Box>
        <Skeleton variant="text" width={96} height={32} />
        <RowSkeleton fields={4} />
        <RowSkeleton fields={4} />
      </Box>
    </ScopeLayout>
  );
}

export function ConfidencePageSkeleton() {
  return (
    <ScopeLayout>
      <Box
        data-page-skeleton="confidence"
        role="status"
        aria-busy="true"
        aria-label="Loading confidence"
        sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}
      >
        <PageChrome crumbs={3} />
        <Skeleton variant="text" width="88%" />
        {["weekly", "monthly", "quarterly"].map((period) => (
          <Box
            key={period}
            sx={{
              display: "flex",
              flexDirection: "column",
              rowGap: 1,
              py: 1,
              borderTop: 1,
              borderColor: "divider",
            }}
          >
            <Skeleton variant="text" width={96} height={32} />
            <Skeleton
              variant="rounded"
              sx={{ width: "100%", height: { xs: 180, sm: 240 } }}
            />
            <FigureSkeletons count={3} />
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {[0, 1, 2, 3, 4].map((index) => (
                <Skeleton
                  key={index}
                  variant="rounded"
                  height={44}
                  sx={{ width: { xs: 44, sm: 48 } }}
                />
              ))}
            </Box>
            <Skeleton
              variant="rounded"
              height={40}
              sx={{ width: { xs: "100%", sm: 180 } }}
            />
          </Box>
        ))}
        <Skeleton
          variant="rounded"
          height={44}
          sx={{ width: { xs: "100%", sm: 168 } }}
        />
        <Skeleton variant="text" width={160} height={32} />
        <Skeleton
          variant="rounded"
          sx={{ width: "100%", height: { xs: 160, sm: 220 } }}
        />
      </Box>
    </ScopeLayout>
  );
}
