import React, { useEffect, useState, useMemo } from 'react';
import {
  Col,
  Row,
  Card,
  Modal,
  InputNumber,
  Progress,
  Tag,
  Space,
  Typography,
  List,
  Tooltip
} from 'antd';
import {
  StarFilled,
  CheckCircleFilled,
  FireOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
  CheckOutlined
} from '@ant-design/icons';
import classNames from 'classnames';
import activityData from '@/constants/activity.json';
import './index.less';

const { Title, Text } = Typography;

const GOALS = [
  { score: 180, label: '一档', color: '#00d2ff', icon: <ThunderboltOutlined /> }, // 电流蓝
  { score: 270, label: '二档', color: '#f7971e', icon: <FireOutlined /> }, // 熔岩橙
  { score: 350, label: '三档', color: '#ed1e79', icon: <TrophyOutlined /> } // 霓虹紫
];

const Activity = () => {
  const [playerLevel] = useState(90);
  const [doubleActivities, setDoubleActivities] = useState(new Set());
  const [completedActivities, setCompletedActivities] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [curActivity, setCurActivity] = useState(null);

  const dayOfWeek = new Date().getDay();

  // 1. 核心逻辑优化：计算带有“预计累计分值”的活动列表
  const activitiesWithExpectation = useMemo(() => {
    let runningScore = 0;
    const today = activityData
      .filter((item) => !item.period || item.period.includes(dayOfWeek))
      .sort((a, b) => a.difficulty - b.difficulty);

    return today.map((item) => {
      const isDouble = doubleActivities.has(item.activityName);
      const basePoint = item.point[playerLevel] || 0;
      const potential = basePoint * (isDouble ? 2 : 1);
      runningScore += potential;

      // 确定该任务所属的梯度颜色：
      // 0-180: 一档蓝 | 181-270: 二档橙 | 271以上: 三档紫
      let tierColor = GOALS[2].color; // 默认为三档颜色（涵盖所有 270 分以上的任务）
      if (runningScore < GOALS[0].score) tierColor = '#bfbfbf';
      else if (runningScore < GOALS[1].score) tierColor = GOALS[0].color;
      else if (runningScore < GOALS[2].score) tierColor = GOALS[1].color;

      return { ...item, expectedCumulative: runningScore, tierColor };
    });
  }, [dayOfWeek, doubleActivities, playerLevel]);
  // 计算当前实际总分
  const currentScore = useMemo(() => {
    return activitiesWithExpectation.reduce((acc, item) => {
      const count = completedActivities[item.activityName] || 0;
      if (count === 0) return acc;

      const isDouble = doubleActivities.has(item.activityName);
      const basePoint = item.point[playerLevel] || 0;
      const totalTimes = item.times || 1;
      const multiplier = isDouble ? 2 : 1;

      return acc + (basePoint * multiplier * count) / totalTimes;
    }, 0);
  }, [activitiesWithExpectation, completedActivities, doubleActivities, playerLevel]);

  const handleToggleDouble = (name) => {
    const next = new Set(doubleActivities);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setDoubleActivities(next);
  };

  const handleToggleComplete = (item) => {
    const isCompleted = !!completedActivities[item.activityName];
    if (isCompleted) {
      const next = { ...completedActivities };
      delete next[item.activityName];
      setCompletedActivities(next);
    } else {
      if (item.times && item.times > 1) {
        setCurActivity(item);
        setModalVisible(true);
      } else {
        setCompletedActivities({
          ...completedActivities,
          [item.activityName]: 1
        });
      }
    }
  };

  const handleModalOk = (count) => {
    setCompletedActivities({
      ...completedActivities,
      [curActivity.activityName]: count
    });
    setModalVisible(false);
  };

  const getStatusInfo = () => {
    if (currentScore >= 350) return GOALS[2];
    if (currentScore >= 270) return GOALS[1];
    if (currentScore >= 180) return GOALS[0];
    return { label: '待达成', color: '#bfbfbf', icon: null };
  };

  const status = getStatusInfo();

  return (
    <div className="activity-container">
      {/* 顶部状态栏 */}
      <Card className="score-card" bordered={false}>
        <Row align="middle" gutter={24}>
          <Col xs={24} sm={8} className="score-display">
            <Text type="secondary">当前活跃度</Text>
            <div className="score-number" style={{ color: status.color }}>
              {Math.floor(currentScore)}
            </div>
            <Tag color={status.color} icon={status.icon} className="status-tag">
              {status.label}
            </Tag>
          </Col>
          <Col xs={24} sm={16}>
            <div className="progress-wrapper">
              <Progress
                percent={(currentScore / 350) * 100}
                strokeColor={{ '0%': '#1890ff', '100%': status.color }}
                showInfo={false}
                strokeWidth={12}
              />
              <div className="goal-markers">
                {GOALS.map((g) => (
                  <div
                    key={g.score}
                    className="marker"
                    style={{ left: `${(g.score / 350) * 100}%` }}>
                    <span className="marker-line" />
                    <span className="marker-label">{g.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </Card>

      {/* 活动列表 */}
      <div className="list-section">
        <Title level={4} className="section-title">
          今日活动清单
        </Title>
        <List
          grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 3, xl: 4, xxl: 4 }}
          dataSource={activitiesWithExpectation}
          renderItem={(item) => {
            const isCompleted = !!completedActivities[item.activityName];
            const isDouble = doubleActivities.has(item.activityName);
            const count = completedActivities[item.activityName] || 0;
            const points = item.point[playerLevel] * (isDouble ? 2 : 1);

            return (
              <List.Item>
                <div className="flip-card-container">
                  <div
                    className={classNames('flip-card-inner', { 'is-flipped': isCompleted })}
                    onClick={() => handleToggleComplete(item)}>
                    {/* 正面：活动详情 */}
                    <div className="card-front">
                      <div className="tier-indicator" style={{ backgroundColor: item.tierColor }} />
                      <Card
                        hoverable
                        className="activity-item-card"
                        actions={[
                          <Tooltip title="设为双倍活动" key="double">
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleDouble(item.activityName);
                              }}>
                              <StarFilled style={{ color: isDouble ? '#fadb14' : '#d9d9d9' }} />
                              <span className="action-text">双倍</span>
                            </div>
                          </Tooltip>,
                          <div key="complete">
                            <div className="uncheck-circle" />
                            <span className="action-text">去完成</span>
                          </div>
                        ]}>
                        <div className="card-content">
                          <div className="card-title-row">
                            <Text strong className="activity-name">
                              {item.activityName}
                            </Text>
                            {isDouble && (
                              <Tag color="gold" size="small">
                                2x
                              </Tag>
                            )}
                          </div>
                          <div className="points-info">
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                              {item.times ? `${points}分 / ${item.times}次` : `${points}分`}
                            </Text>
                            <Text
                              type="secondary"
                              style={{
                                color: item.tierColor,
                                fontSize: '12px',
                                fontWeight: 'bold'
                              }}>
                              累积: {Math.floor(item.expectedCumulative)}
                            </Text>
                          </div>
                        </div>
                      </Card>
                    </div>

                    {/* 背面：已完成状态 */}
                    <div className="card-back">
                      <CheckOutlined className="done-icon" />
                      <Text strong style={{ color: '#52c41a', fontSize: '16px' }}>
                        已获得 {Math.floor((points * count) / (item.times || 1))} 分
                      </Text>
                      <Text type="secondary" style={{ marginTop: '2px', fontSize: '12px' }}>
                        {item.activityName}
                        {item.times > 1 ? ` (${count}/${item.times})` : ''}
                      </Text>
                    </div>
                  </div>
                </div>
              </List.Item>
            );
          }}
        />
      </div>

      {modalVisible && (
        <CompleteModal
          open={modalVisible}
          onOk={handleModalOk}
          onCancel={() => setModalVisible(false)}
          maxTimes={curActivity?.times}
          initialValue={completedActivities[curActivity?.activityName] || curActivity?.times}
        />
      )}
    </div>
  );
};

const CompleteModal = ({ open, onOk, onCancel, maxTimes, initialValue }) => {
  const [val, setVal] = useState(initialValue);
  return (
    <Modal
      title="记录完成次数"
      open={open}
      onOk={() => onOk(val)}
      onCancel={onCancel}
      okText="确定"
      cancelText="取消"
      width={300}
      centered
      destroyOnClose>
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <Space direction="vertical" size="middle">
          <Text>请选择已完成的次数（最高 {maxTimes} 次）</Text>
          <InputNumber
            min={1}
            max={maxTimes}
            value={val}
            onChange={setVal}
            size="large"
            style={{ width: '120px' }}
          />
        </Space>
      </div>
    </Modal>
  );
};

export default Activity;
