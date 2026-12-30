import "react";

// Variabel CSS boleh ditulis langsung di style.
declare module "react" {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined;
  }
}
