import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { query, location, employment_type } = await req.json();

    const rapidApiKey = Deno.env.get('RAPIDAPI_KEY');
    if (!rapidApiKey) {
      return Response.json({ error: 'RAPIDAPI_KEY not set' }, { status: 500 });
    }

    const params = new URLSearchParams({
      query: query || 'software engineer',
      page: '1',
      num_pages: '2',
      date_posted: 'today',
    });

    if (location) params.set('location', location);
    if (employment_type) params.set('employment_type', employment_type);

    const response = await fetch(`https://jsearch.p.rapidapi.com/search?${params.toString()}`, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': 'jsearch.p.rapidapi.com',
        'x-rapidapi-key': rapidApiKey,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return Response.json({ error: `JSearch API error: ${response.status} - ${errorText}` }, { status: response.status });
    }

    const data = await response.json();
    const jobs = (data.data || []).map(job => {
      const linkedinSearch = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(job.job_title + ' ' + job.employer_name)}`;
      const apply_url = job.job_apply_link || linkedinSearch;

      return {
        title: job.job_title,
        company: job.employer_name,
        location: job.job_city ? `${job.job_city}, ${job.job_state || job.job_country}` : (job.job_country || 'Remote'),
        work_type: job.job_is_remote ? 'remote' : 'onsite',
        description: job.job_description?.slice(0, 500) || '',
        required_skills: job.job_required_skills || [],
        apply_url,
        post_date: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc).toLocaleDateString() : '',
        experience_level: job.job_required_experience?.required_experience_in_months
          ? `${Math.round(job.job_required_experience.required_experience_in_months / 12)} years`
          : '',
        salary_range: job.job_min_salary && job.job_max_salary
          ? `$${Math.round(job.job_min_salary / 1000)}k - $${Math.round(job.job_max_salary / 1000)}k`
          : '',
        source: job.job_publisher || 'JSearch',
        employer_logo: job.employer_logo || '',
      };
    });

    return Response.json({ jobs });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
