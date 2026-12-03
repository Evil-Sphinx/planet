import { useState, useMemo } from 'react';
import {
  Button,
  Col,
  Row,
  Card,
  Modal,
  Progress,
  Segmented,
  Tag,
  Space,
  Typography,
  List,
  Tooltip
} from 'antd';
import {
  StarFilled,
  FireOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
  CheckOutlined,
  MinusOutlined,
  PlusOutlined
} from '@ant-design/icons';
import classNames from 'classnames';
import activityData from '@/constants/activity.json';
import './index.less';

const { Title, Text } = Typography;

const LEVEL_GOALS = {
  90: [180, 270, 350],
  100: [200, 280, 350]
};

const LEVEL_OPTIONS = Object.keys(LEVEL_GOALS).map((level) => ({
  label: `${level} 级`,
  value: level
}));

const GOAL_STYLES = [
  { label: '一档', color: '#00d2ff', icon: <ThunderboltOutlined /> },
  { label: '二档', color: '#f7971e', icon: <FireOutlined /> },
  { label: '三档', color: '#ed1e79', icon: <TrophyOutlined /> }
];

const UNREACHED = { label: '待达成', color: '#bfbfbf', icon: null };
const EMPTY_PROGRESS = { completedActivities: {}, doubleActivities: new Set() };

const getStatus = (score, [first, second, third]) => {
  if (score >= third) return GOAL_STYLES[2];
  if (score >= second) return GOAL_STYLES[1];
  if (score >= first) return GOAL_STYLES[0];
  return UNREACHED;
};

const Activity = () => {
  const [playerLevel, setPlayerLevel] = useState('90');
  const [progressByLevel, setProgressByLevel] = useState({});
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);
  const [curActivity, setCurActivity] = useState(null);

  const goals = LEVEL_GOALS[playerLevel];
  const maxScore = goals[2];
  const { completedActivities, doubleActivities } = progressByLevel[playerLevel] ?? EMPTY_PROGRESS;
  const dayOfWeek = new Date().getDay();

  const activitiesWithExpectation = useMemo(() => {
    let runningScore = 0;
    const today = activityData
      .filter((item) => typeof item.point[playerLevel] === 'number')
      .filter((item) => !item.period || item.period.includes(dayOfWeek))
      .sort((a, b) => a.difficulty - b.difficulty);

    return today.map((item) => {
      const isDouble = doubleActivities.has(item.activityName);
      const points = item.point[playerLevel] * (isDouble ? 2 : 1);
      runningScore += points;
      return {
        ...item,
        points,
        isDouble,
        expectedCumulative: runningScore,
        tierColor: getStatus(runningScore, goals).color
      };
    });
  }, [dayOfWeek, doubleActivities, goals, playerLevel]);

  const currentScore = useMemo(() => {
    return activitiesWithExpectation.reduce((acc, item) => {
      const count = completedActivities[item.activityName] || 0;
      return acc + (item.points * count) / (item.times || 1);
    }, 0);
  }, [activitiesWithExpectation, completedActivities]);

  const updateLevelProgress = (update) => {
    setProgressByLevel((previous) => ({
      ...previous,
      [playerLevel]: update(previous[playerLevel] ?? EMPTY_PROGRESS)
    }));
  };

  const setCompletedCount = (name, count) => {
    updateLevelProgress((progress) => ({
      ...progress,
      completedActivities: { ...progress.completedActivities, [name]: count }
    }));
  };

  const handleToggleDouble = (name) => {
    updateLevelProgress((progress) => {
      const next = new Set(progress.doubleActivities);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return { ...progress, doubleActivities: next };
    });
  };

  const handleToggleComplete = (item) => {
    if (completedActivities[item.activityName]) {
      setCompletedCount(item.activityName, 0);
    } else if (item.times > 1) {
      setCurActivity(item);
    } else {
      setCompletedCount(item.activityName, 1);
    }
  };

  const handleReset = () => {
    updateLevelProgress(() => EMPTY_PROGRESS);
    setResetConfirmVisible(false);
  };

  const status = getStatus(currentScore, goals);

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
                percent={Math.min(100, (currentScore / maxScore) * 100)}
                strokeColor={{ '0%': '#1890ff', '100%': status.color }}
                showInfo={false}
                strokeWidth={12}
              />
              <div className="goal-markers">
                {goals.map((score) => (
                  <div
                    key={score}
                    className="marker"
                    style={{ left: `${(score / maxScore) * 100}%` }}>
                    <span className="marker-line" />
                    <span className="marker-label">{score}</span>
                  </div>
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </Card>

      {/* 活动列表 */}
      <div className="list-section">
        <div className="list-heading">
          <Title level={4} className="section-title">
            今日活动清单
          </Title>
          <div className="list-actions">
            <Segmented
              aria-label="角色等级"
              options={LEVEL_OPTIONS}
              value={playerLevel}
              onChange={setPlayerLevel}
            />
            <Button danger onClick={() => setResetConfirmVisible(true)}>
              重置
            </Button>
          </div>
        </div>
        <List
          grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 3, xl: 4, xxl: 4 }}
          dataSource={activitiesWithExpectation}
          renderItem={(item) => {
            const count = completedActivities[item.activityName] || 0;
            const isCompleted = count > 0;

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
                              <StarFilled
                                style={{ color: item.isDouble ? '#fadb14' : '#d9d9d9' }}
                              />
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
                            {item.isDouble && (
                              <Tag color="gold" size="small">
                                2x
                              </Tag>
                            )}
                          </div>
                          <div className="points-info">
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                              {item.times > 1
                                ? `${item.points}分 / ${item.times}次`
                                : `${item.points}分`}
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
                        已获得 {Math.floor((item.points * count) / (item.times || 1))} 分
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

      {curActivity && (
        <CompleteModal
          onOk={(count) => {
            setCompletedCount(curActivity.activityName, count);
            setCurActivity(null);
          }}
          onCancel={() => setCurActivity(null)}
          maxTimes={curActivity.times}
        />
      )}
      <Modal
        title={`重置 ${playerLevel} 级活跃记录`}
        open={resetConfirmVisible}
        onOk={handleReset}
        onCancel={() => setResetConfirmVisible(false)}
        okText="确认重置"
        okButtonProps={{ danger: true }}
        cancelText="取消"
        width={320}
        centered>
        将清空当前等级的完成次数和双倍标记。
      </Modal>
    </div>
  );
};

const CompleteModal = ({ onOk, onCancel, maxTimes }) => {
  const [count, setCount] = useState(maxTimes);
  return (
    <Modal
      title="记录完成次数"
      open
      onOk={() => onOk(count)}
      onCancel={onCancel}
      okText="确定"
      cancelText="取消"
      width={300}
      centered>
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <Space direction="vertical" size="middle">
          <Text>请选择已完成的次数（最高 {maxTimes} 次）</Text>
          <Space size="middle">
            <Button
              aria-label="减少次数"
              icon={<MinusOutlined />}
              onClick={() => setCount((count) => (count === 1 ? maxTimes : count - 1))}
            />
            <Text
              strong
              style={{ display: 'inline-block', minWidth: 32, fontSize: 24 }}
              aria-live="polite">
              {count}
            </Text>
            <Button
              aria-label="增加次数"
              icon={<PlusOutlined />}
              onClick={() => setCount((count) => (count === maxTimes ? 1 : count + 1))}
            />
          </Space>
        </Space>
      </div>
    </Modal>
  );
};

export default Activity;
