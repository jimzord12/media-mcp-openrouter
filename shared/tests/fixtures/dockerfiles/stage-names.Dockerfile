FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS base
RUN echo ok

FROM base AS build
RUN echo build

FROM --platform=$BUILDPLATFORM base AS deps
RUN echo deps

FROM --platform=linux/amd64 base AS runtime
CMD ["node"]
