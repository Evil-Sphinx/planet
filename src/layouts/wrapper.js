import { Layout } from 'antd';
import React from 'react';
import { useRouteMatch } from 'react-router-dom';
import Sidebar from './sidebar';

const { Content } = Layout;
const Wrapper = (props) => {
  const { children } = props;
  const activityPage = useRouteMatch({ path: '/activity', exact: true });
  return (
    <Layout className={activityPage ? 'wrapper activity-layout' : 'wrapper'}>
      <Sidebar />
      <Content className="main">
        {React.Children.map(children, (child) => React.cloneElement(child))}
      </Content>
    </Layout>
  );
};

export default Wrapper;
