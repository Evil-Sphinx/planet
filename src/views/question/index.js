import React, { useEffect, useState, useMemo } from 'react';
import './index.less';
import { Card, Input, Table } from 'antd';

import questions from '@/constants/questions.json';

const PAGE_SIZE = 10;

const Question = () => {
  // 1. 预处理数据：提前转小写，避免在搜索循环中重复调用 toLowerCase()
  const searchableQuestions = useMemo(() => {
    return questions.map((q) => ({
      ...q,
      _q: (q.question || '').toLowerCase(),
      _a: (q.answer || '').toLowerCase(),
      _i: (q.indexes || '').toLowerCase()
    }));
  }, []);

  const [data, setData] = useState(questions);
  const [keyword, setKeyword] = useState(''); // 用于绑定的输入值
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  // 2. 防抖搜索逻辑
  useEffect(() => {
    const timer = setTimeout(() => {
      handlePerformSearch(keyword);
    }, 300); // 300ms 防抖

    return () => clearTimeout(timer);
  }, [keyword]);

  const handlePerformSearch = (val) => {
    const value = val.trim().toLowerCase();

    if (!value) {
      setData(questions);
      setPageNo(1);
      return;
    }

    const filtered = searchableQuestions
      .map((q) => {
        let score = 0;
        const { _q: qText, _a: aText, _i: iText } = q;

        // 基础过滤优化：如果不包含关键词，直接返回 0 分
        if (!qText.includes(value) && !aText.includes(value) && !iText.includes(value)) {
          return { ...q, score: 0 };
        }

        // 1. 中文题目匹配 (权重最高)
        if (qText.includes(value)) {
          score += 1000;
          if (qText === value) score += 500;
          if (qText.startsWith(value)) score += 200;
          score += 100 / (qText.indexOf(value) + 1);
        }

        // 2. 中文答案匹配
        // if (aText.includes(value)) {
        //   score += 500;
        //   if (aText === value) score += 200;
        //   if (aText.startsWith(value)) score += 100;
        //   score += 50 / (aText.indexOf(value) + 1);
        // }

        // 3. 拼音首字母匹配
        if (iText.includes(value)) {
          score += 100;
          if (iText === value) score += 50;
          if (iText.startsWith(value)) score += 30;
          score += 10 / (iText.indexOf(value) + 1);
        }

        return { ...q, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    setData(filtered);
    setPageNo(1);
  };

  const handleInputChange = (e) => {
    setKeyword(e.target.value);
  };

  const pagination = {
    current: pageNo,
    pageSize: pageSize,
    total: data ? data.length : 0,
    hideOnSinglePage: true,
    onChange: (page, pageSize) => {
      setPageNo(page);
      setPageSize(pageSize);
    }
  };

  const columns = [
    {
      title: '题目',
      dataIndex: 'question',
      key: 'question',
      render: (text) => <span className="question">{text}</span>
    },
    {
      title: '答案',
      dataIndex: 'answer',
      key: 'answer',
      render: (text) => <span className="answer">{text}</span>
    }
  ];

  return (
    <div className="questionWrap">
      <Input
        size="large"
        placeholder="搜索题目或拼音首字母..."
        value={keyword}
        onChange={handleInputChange}
      />
      <Card style={{ marginTop: '20px' }}>
        <Table columns={columns} dataSource={data} pagination={pagination} rowKey="id" />
      </Card>
    </div>
  );
};

export default Question;
