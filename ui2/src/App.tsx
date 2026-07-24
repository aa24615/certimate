import "reflect-metadata";
import { useEffect, useState } from "react";
import { RouterProvider } from "react-router-dom";
import {
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconExclamationCircleFilled,
  IconEye,
  IconEyeOff,
  IconInfoCircleFilled,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import { App, ConfigProvider, Empty, type ThemeConfig, theme } from "antd";

import { useBrowserTheme } from "@/hooks";
import { useAntdLocale, useDayjsLocale, useZodLocale } from "@/i18n";
import { router } from "@/routers";

const antdThemesMap: Record<string, ThemeConfig> = {
  light: { algorithm: theme.defaultAlgorithm },
  dark: { algorithm: theme.darkAlgorithm },
};

const ui2ThemeTokens = {
  light: {
    colorPrimary: "#1677ff",
    colorLink: "#1677ff",
    colorBgBase: "#f5f7fa",
    colorTextBase: "#1f1f1f",
    borderRadius: 8,
    wireframe: false,
  },
  dark: {
    colorPrimary: "#4096ff",
    colorLink: "#4096ff",
    colorBgBase: "#0d1117",
    colorTextBase: "#e6edf3",
    borderRadius: 8,
    wireframe: false,
  },
};

const RootApp = () => {
  const { theme: browserTheme } = useBrowserTheme();

  const [antdTheme, setAntdTheme] = useState(antdThemesMap[browserTheme]);
  const antdLocale = useAntdLocale();
  useDayjsLocale();
  useZodLocale();

  useEffect(() => {
    setAntdTheme(antdThemesMap[browserTheme]);

    const root = window.document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(browserTheme);
    root.setAttribute("data-ui", "ui2");
  }, [browserTheme]);

  const tokens = ui2ThemeTokens[browserTheme as keyof typeof ui2ThemeTokens] ?? ui2ThemeTokens.light;

  return (
    <ConfigProvider
      locale={antdLocale}
      theme={{
        ...antdTheme,
        token: {
          ...tokens,
          colorInfo: browserTheme === "dark" ? "#58a6ff" : "#1677ff",
          colorSuccess: browserTheme === "dark" ? "#3fb950" : "#52c41a",
          colorWarning: browserTheme === "dark" ? "#d29922" : "#faad14",
          colorError: browserTheme === "dark" ? "#f85149" : "#ff4d4f",
          screenXS: 30 * 16,
          screenSM: 40 * 16,
          screenMD: 48 * 16,
          screenLG: 64 * 16,
          screenXL: 80 * 16,
          screenXXL: 96 * 16,
          padding: 16,
        },
        components: {
          Layout: {
            bodyBg: tokens.colorBgBase,
            headerBg: browserTheme === "dark" ? "#161b22" : "#ffffff",
            siderBg: browserTheme === "dark" ? "#161b22" : "#ffffff",
          },
          Menu: {
            itemBorderRadius: 8,
            itemMarginInline: 8,
            itemMarginBlock: 4,
          },
          Card: {
            borderRadiusLG: 12,
          },
          Form: {
            itemMarginBottom: 24,
          },
        },
      }}
      alert={{
        closeIcon: <IconX size="1.25em" />,
        errorIcon: <IconCircleXFilled size="1em" />,
        infoIcon: <IconInfoCircleFilled size="1em" />,
        successIcon: <IconCircleCheckFilled size="1em" />,
        warningIcon: <IconExclamationCircleFilled size="1em" />,
      }}
      collapse={{
        expandIcon: (panelProps) => {
          if (panelProps.showArrow != void 0 && !panelProps.showArrow) return void 0;
          return panelProps.isActive ? <IconChevronDown size="1.25em" /> : <IconChevronRight size="1.25em" />;
        },
      }}
      drawer={{ closeIcon: <IconX size="1.25em" /> }}
      empty={{ image: Empty.PRESENTED_IMAGE_SIMPLE }}
      inputPassword={{
        iconRender: (visible) => (visible ? <IconEye size="1.25em" /> : <IconEyeOff size="1.25em" />),
      }}
      inputSearch={{ searchIcon: <IconSearch size="1.25em" /> }}
      modal={{ closeIcon: <IconX size="1.25em" /> }}
      notification={{ closeIcon: <IconX size="1.25em" /> }}
      select={{
        menuItemSelectedIcon: <IconCheck size="1.25em" />,
        removeIcon: <IconX size="1.25em" />,
      }}
    >
      <App>
        <RouterProvider router={router} />
      </App>
    </ConfigProvider>
  );
};

export default RootApp;
