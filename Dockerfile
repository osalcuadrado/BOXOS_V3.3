FROM rust:1.85.1-slim AS rust-toolchain
RUN rustup target add wasm32-unknown-unknown
WORKDIR /engine
COPY engine/ ./
RUN cargo test --locked && cargo build --locked --release --target wasm32-unknown-unknown

FROM node:24-slim
WORKDIR /app
COPY . .
COPY --from=rust-toolchain /engine/target/wasm32-unknown-unknown/release/pit_engine.wasm /app/public/pit-engine.wasm
RUN npm test && npm run test:wasm
ENV HOST=0.0.0.0 PORT=8787 PIT_DATA_DIR=/data
VOLUME /data
EXPOSE 8787
CMD ["node","server/portable.mjs"]
