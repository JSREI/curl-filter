import React from 'react';
import { Button, Dropdown, Tooltip } from 'antd';
import { DesktopOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '../theme/useThemeMode';
import type { ThemeMode } from '../theme/themeMode';

/**
 * 主题切换：点一下在明暗之间切换，长按（或从下拉菜单）可显式选「跟随系统」。
 *
 * 图标反映的是当前渲染出来的主题，而不是用户选择的模式——
 * 跟随系统且系统是深色时，按钮就是月亮。
 */
const ThemeToggle: React.FC = () => {
  const { t } = useTranslation();
  const { mode, resolved, setMode, toggle } = useThemeMode();

  const isDark = resolved === 'dark';
  const label = isDark ? t('theme.themeSwitchToLight') : t('theme.themeSwitchToDark');

  return (
    <Dropdown
      trigger={['contextMenu']}
      menu={{
        selectable: true,
        selectedKeys: [mode],
        items: [
          { key: 'light', icon: <SunOutlined />, label: t('theme.themeLight') },
          { key: 'dark', icon: <MoonOutlined />, label: t('theme.themeDark') },
          { key: 'system', icon: <DesktopOutlined />, label: t('theme.themeSystem') }
        ],
        onClick: ({ key }) => setMode(key as ThemeMode)
      }}
    >
      <span>
        <Tooltip title={label}>
          <Button
            type="text"
            shape="circle"
            aria-label={label}
            onClick={toggle}
            icon={isDark ? <MoonOutlined /> : <SunOutlined />}
          />
        </Tooltip>
      </span>
    </Dropdown>
  );
};

export default ThemeToggle;
