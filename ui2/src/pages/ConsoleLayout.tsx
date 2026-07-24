import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  IconBrandGithub,
  IconCertificate,
  IconCodeDots,
  IconFingerprint,
  IconHelpCircle,
  IconHierarchy3,
  IconHome,
  IconMenu2,
  IconPower,
  IconSettings,
  IconUser,
} from "@tabler/icons-react";
import { Alert, Avatar, Badge, Button, Dropdown, Layout, Menu, type MenuProps, Space, Typography, theme } from "antd";

import AppLocale from "@/components/AppLocale";
import AppTheme from "@/components/AppTheme";
import AppVersion from "@/components/AppVersion";
import Show from "@/components/Show";
import { APP_DOCUMENT_URL, APP_REPO_URL } from "@/domain/app";
import { getAuthStore } from "@/repository/admin";
import { isBrowserHappy } from "@/utils/browser";

const { Header, Sider, Content } = Layout;

const ConsoleLayout = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const [collapsed, setCollapsed] = useState(false);

  const auth = getAuthStore();
  if (!auth.isValid || !auth.isSuperuser) {
    return <Navigate to="/login" />;
  }

  const handleLogout = () => {
    auth.clear();
    navigate("/login");
  };

  const userMenuItems = [
    {
      key: "settings",
      icon: <IconSettings size="1em" />,
      label: t("settings.page.heading"),
      onClick: () => navigate("/settings/account"),
    },
    {
      key: "document",
      icon: <IconHelpCircle size="1em" />,
      label: t("common.menu.gethelp"),
      onClick: () => window.open(APP_DOCUMENT_URL, "_blank"),
    },
    { type: "divider" as const },
    {
      key: "logout",
      icon: <IconPower size="1em" />,
      label: t("common.menu.logout"),
      danger: true,
      onClick: handleLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: token.colorBgBase }}>
      <Show when={!isBrowserHappy()}>
        <Alert banner closable showIcon title={t("common.text.happy_browser")} type="warning" />
      </Show>

      <Sider
        breakpoint="lg"
        collapsed={collapsed}
        collapsedWidth={72}
        onBreakpoint={(broken) => setCollapsed(broken)}
        style={{
          background: token.colorBgContainer,
          borderRight: `1px solid ${token.colorBorderSecondary}`,
          position: "sticky",
          top: 0,
          height: "100vh",
          overflow: "auto",
        }}
        trigger={null}
        width={240}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: collapsed ? "20px 16px" : "20px 24px" }}>
          <img src="/logo.svg" style={{ width: 36, height: 36 }} alt="Certimate" />
          {!collapsed && (
            <div>
              <Typography.Text strong style={{ fontSize: 16, display: "block" }}>
                Certimate
              </Typography.Text>
              <Badge color="blue" text="UI v2" style={{ fontSize: 11 }} />
            </div>
          )}
        </div>
        <SiderMenu collapsed={collapsed} />
      </Sider>

      <Layout>
        <Header
          style={{
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 10,
          }}
        >
          <Space>
            <Button className="lg:hidden" icon={<IconMenu2 size="1.1em" />} type="text" onClick={() => setCollapsed(!collapsed)} />
            <Typography.Title level={5} style={{ margin: 0, fontWeight: 500 }}>
              SSL 证书自动化管理平台
            </Typography.Title>
          </Space>

          <Space size="middle">
            <AppTheme.Dropdown>
              <Button icon={<AppTheme.Icon size="1.1em" />} type="text" />
            </AppTheme.Dropdown>
            <AppLocale.Dropdown>
              <Button icon={<AppLocale.Icon size="1.1em" />} type="text" />
            </AppLocale.Dropdown>
            <AppVersion.Badge>
              <Button icon={<IconBrandGithub size="1.1em" />} type="text" onClick={() => window.open(APP_REPO_URL, "_blank")} />
            </AppVersion.Badge>
            <Dropdown menu={{ items: userMenuItems }}>
              <Button type="text" style={{ height: 40, paddingInline: 8 }}>
                <Space>
                  <Avatar size="small" icon={<IconUser size="1em" />} style={{ backgroundColor: token.colorPrimary }} />
                  <Typography.Text>{auth.record?.email || "Admin"}</Typography.Text>
                </Space>
              </Button>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding: 24, minHeight: "calc(100vh - 64px)" }}>
          <div style={{ maxWidth: 1440, margin: "0 auto" }}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

const SiderMenu = memo(({ collapsed, onSelect }: { collapsed?: boolean; onSelect?: (key: string) => void }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const menuDefs: Array<[string, string, React.ReactNode]> = [
    ["/", "dashboard.page.heading", <IconHome size="1em" />],
    ["/workflows", "workflow.page.heading", <IconHierarchy3 size="1em" />],
    ["/certificates", "certificate.page.heading", <IconCertificate size="1em" />],
    ["/accesses", "access.page.heading", <IconFingerprint size="1em" />],
    ["/presets", "preset.page.heading", <IconCodeDots size="1em" />],
    ["/settings", "settings.page.heading", <IconSettings size="1em" />],
  ];

  const menuItems: MenuProps["items"] = menuDefs.map(([key, label, icon]) => ({
    key,
    icon: <span className="anticon">{icon}</span>,
    label: t(label),
    onClick: () => {
      navigate(key);
      onSelect?.(key);
    },
  }));

  const selectedKey =
    menuDefs.find(([key]) => key === location.pathname)?.[0] ??
    menuDefs.find(([key]) => key !== "/" && location.pathname.startsWith(key))?.[0];

  return (
    <Menu
      inlineCollapsed={collapsed}
      items={menuItems}
      mode="inline"
      selectedKeys={selectedKey ? [selectedKey] : []}
      style={{ borderInlineEnd: "none", background: "transparent", padding: "0 8px" }}
    />
  );
});

export default ConsoleLayout;
