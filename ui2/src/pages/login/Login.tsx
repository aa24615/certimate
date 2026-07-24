import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { IconArrowRight, IconLock, IconMail, IconShieldLock } from "@tabler/icons-react";
import { App, Button, Card, Col, Form, Input, Row, Space, Typography, theme } from "antd";
import { createSchemaFieldRule } from "antd-zod";
import { z } from "zod";

import AppDocument from "@/components/AppDocument";
import AppLocale from "@/components/AppLocale";
import AppTheme from "@/components/AppTheme";
import AppVersion from "@/components/AppVersion";
import { useAntdForm } from "@/hooks";
import { authWithPassword } from "@/repository/admin";
import { unwrapErrMsg } from "@/utils/error";

const Login = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { notification } = App.useApp();
  const { token } = theme.useToken();

  const formSchema = z.object({
    username: z.email(),
    password: z.string().min(10).max(256),
  });
  const formRule = createSchemaFieldRule(formSchema);
  const { form: formInst, formPending, formProps } = useAntdForm<z.infer<typeof formSchema>>({
    initialValues: { username: "", password: "" },
    onSubmit: async (values) => {
      try {
        await authWithPassword(values.username, values.password);
        await navigate("/");
      } catch (err) {
        notification.error({ title: t("common.text.request_error"), description: unwrapErrMsg(err) });
        throw err;
      }
    },
  });

  return (
    <Row style={{ minHeight: "100vh" }}>
      <Col
        lg={12}
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "48px 64px",
          background: `linear-gradient(135deg, ${token.colorPrimary} 0%, #0958d9 100%)`,
          color: "#fff",
        }}
        xs={0}
      >
        <Space direction="vertical" size={24}>
          <img src="/logo.svg" style={{ width: 64, filter: "brightness(0) invert(1)" }} alt="Certimate" />
          <Typography.Title level={2} style={{ color: "#fff", margin: 0 }}>
            Certimate UI v2
          </Typography.Title>
          <Typography.Paragraph style={{ color: "rgba(255,255,255,0.85)", fontSize: 16, maxWidth: 400 }}>
            全新界面，基于 Ant Design 构建。SSL 证书申请、部署、续期、监控全流程自动化。
          </Typography.Paragraph>
          <Space>
            <IconShieldLock size={20} />
            <Typography.Text style={{ color: "rgba(255,255,255,0.9)" }}>安全 · 高效 · 开源</Typography.Text>
          </Space>
        </Space>
      </Col>

      <Col lg={12} style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} xs={24}>
        <Card style={{ width: "100%", maxWidth: 420, boxShadow: token.boxShadowSecondary }} variant="borderless">
          <Space direction="vertical" size={8} style={{ width: "100%", marginBottom: 32 }}>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {t("login.form.submit.button")}
            </Typography.Title>
            <Typography.Text type="secondary">使用管理员账号登录控制台</Typography.Text>
          </Space>

          <Form {...formProps} form={formInst} disabled={formPending} layout="vertical" validateTrigger="onBlur">
            <Form.Item name="username" label={t("login.form.username.label")} rules={[formRule]}>
              <Input autoFocus placeholder={t("login.form.username.placeholder")} prefix={<IconMail size="1em" />} size="large" />
            </Form.Item>
            <Form.Item name="password" label={t("login.form.password.label")} rules={[formRule]}>
              <Input.Password placeholder={t("login.form.password.placeholder")} prefix={<IconLock size="1em" />} size="large" />
            </Form.Item>
            <Form.Item style={{ marginTop: 32 }}>
              <Button block htmlType="submit" icon={<IconArrowRight size="1em" />} iconPlacement="end" loading={formPending} size="large" type="primary">
                {t("login.form.submit.button")}
              </Button>
            </Form.Item>
          </Form>

          <div style={{ textAlign: "center", marginTop: 16 }}>
            <Typography.Text type="secondary">{t("login.register.prompt")} </Typography.Text>
            <Button type="link" onClick={() => navigate("/register")} style={{ padding: 0 }}>
              {t("login.register.cta")}
            </Button>
          </div>

          <div style={{ marginTop: 32, textAlign: "center" }}>
            <Space separator={<span style={{ color: token.colorBorder }}>|</span>}>
              <AppLocale.LinkButton />
              <AppTheme.LinkButton />
              <AppDocument.LinkButton />
              <AppVersion.LinkButton />
            </Space>
          </div>
        </Card>
      </Col>
    </Row>
  );
};

export default Login;
